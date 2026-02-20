import { ActionItem, Segment } from '../types';
import { ulid } from '../utils/ulid';

interface ExtractionResult {
  actionItems: ActionItem[];
  topics: string[];
  decisions: string[];
}

const COMMITMENT_PATTERNS = [
  /\b(?:I'll|I will|I'm going to|I can|let me|I'm gonna)\s+(.{10,80})/i,
  /\b(?:I need to|I have to|I should|I must|I gotta)\s+(.{10,80})/i,
];

const REQUEST_PATTERNS = [
  /\b(?:can you|could you|would you|please|will you)\s+(.{10,80})/i,
];

const REMINDER_PATTERNS = [
  /\b(?:remind me to|don't forget to|remember to|make sure to)\s+(.{10,80})/i,
];

const DEADLINE_PATTERNS = [
  /\b(?:by|before|until|no later than)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|end of (?:day|week|month)|next\s+\w+)/i,
  /\b(?:by|before)\s+(\d{1,2}\/\d{1,2}|\w+\s+\d{1,2})/i,
];

const DECISION_PATTERNS = [
  /\b(?:we decided|let's go with|the plan is|we agreed|we'll do)\s+(.{10,120})/i,
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
  'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from',
  'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'between', 'out', 'off', 'over', 'under', 'again', 'further', 'then',
  'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each',
  'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
  'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
  'just', 'because', 'but', 'and', 'or', 'if', 'while', 'that', 'this',
  'these', 'those', 'what', 'which', 'who', 'whom', 'its', 'it', 'he',
  'she', 'they', 'them', 'we', 'you', 'your', 'my', 'his', 'her', 'our',
  'their', 'about', 'also', 'back', 'been', 'like', 'going', 'think',
  'know', 'yeah', 'okay', 'right', 'well', 'really', 'actually', 'thing',
  'things', 'make', 'said', 'say', 'says',
]);

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function cleanTaskText(raw: string): string {
  let text = raw.trim();
  text = text.replace(/[.!?,;:]+$/, '').trim();
  text = text.replace(/\s+/g, ' ');
  if (text.length > 0) {
    text = text[0].toUpperCase() + text.slice(1);
  }
  return text;
}

function resolveRelativeDate(reference: string, baseTimestamp: number): string | null {
  const base = new Date(baseTimestamp);
  const lower = reference.toLowerCase().trim();

  if (lower === 'tomorrow') {
    const d = new Date(base);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }

  if (lower === 'end of day') {
    return base.toISOString().split('T')[0];
  }

  if (lower === 'end of week') {
    const d = new Date(base);
    const dayOfWeek = d.getDay();
    const daysUntilFriday = (5 - dayOfWeek + 7) % 7 || 7;
    d.setDate(d.getDate() + daysUntilFriday);
    return d.toISOString().split('T')[0];
  }

  if (lower === 'end of month') {
    const d = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    return d.toISOString().split('T')[0];
  }

  const dayIndex = DAY_NAMES.indexOf(lower);
  if (dayIndex !== -1) {
    const d = new Date(base);
    const currentDay = d.getDay();
    const daysAhead = (dayIndex - currentDay + 7) % 7 || 7;
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  }

  const nextMatch = lower.match(/^next\s+(\w+)$/);
  if (nextMatch) {
    const nextDayIndex = DAY_NAMES.indexOf(nextMatch[1]);
    if (nextDayIndex !== -1) {
      const d = new Date(base);
      const currentDay = d.getDay();
      let daysAhead = (nextDayIndex - currentDay + 7) % 7;
      if (daysAhead <= 0) daysAhead += 7;
      d.setDate(d.getDate() + daysAhead);
      return d.toISOString().split('T')[0];
    }

    if (nextMatch[1] === 'week') {
      const d = new Date(base);
      d.setDate(d.getDate() + 7);
      return d.toISOString().split('T')[0];
    }
    if (nextMatch[1] === 'month') {
      const d = new Date(base);
      d.setMonth(d.getMonth() + 1);
      return d.toISOString().split('T')[0];
    }
  }

  return null;
}

function computePriority(dueDate: string | null): 'high' | 'medium' | 'low' {
  if (!dueDate) return 'medium';
  const now = new Date();
  const due = new Date(dueDate);
  const diffDays = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 2) return 'high';
  if (diffDays <= 7) return 'medium';
  return 'low';
}

function normalizedLevenshtein(a: string, b: string): number {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  const maxLen = Math.max(la.length, lb.length);
  if (maxLen === 0) return 0;

  const matrix: number[][] = [];
  for (let i = 0; i <= la.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= lb.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= la.length; i++) {
    for (let j = 1; j <= lb.length; j++) {
      const cost = la[i - 1] === lb[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }
  return matrix[la.length][lb.length] / maxLen;
}

function findDeadlineNear(text: string, baseTimestamp: number): { dueDate: string; source: 'explicit' } | null {
  for (const pattern of DEADLINE_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const resolved = resolveRelativeDate(match[1], baseTimestamp);
      if (resolved) return { dueDate: resolved, source: 'explicit' };
    }
  }
  return null;
}

export class ActionItemExtractor {
  extract(conversationId: string, segments: Segment[]): ExtractionResult {
    const actionItems = this.extractFromPatterns(conversationId, segments);
    const topics = this.extractTopics(segments);
    const decisions = this.extractDecisions(segments);
    return { actionItems, topics, decisions };
  }

  private extractFromPatterns(conversationId: string, segments: Segment[]): ActionItem[] {
    const raw: ActionItem[] = [];
    const now = Date.now();
    const baseTimestamp = segments.length > 0 ? segments[0].startTime : now;

    for (const seg of segments) {
      const isUser = seg.speakerName === 'You' || seg.speakerId === 'spk_0';

      for (const pattern of COMMITMENT_PATTERNS) {
        const match = seg.text.match(pattern);
        if (!match?.[1]) continue;
        const task = cleanTaskText(match[1]);
        if (task.length < 5) continue;
        const deadline = findDeadlineNear(seg.text, baseTimestamp);
        const dueDate = deadline?.dueDate ?? null;
        raw.push({
          id: ulid(),
          conversationId,
          task,
          owner: 'user',
          ownerName: seg.speakerName ?? 'Unknown',
          assigneeName: null,
          dueDate,
          dueDateSource: deadline?.source ?? null,
          priority: computePriority(dueDate),
          status: 'pending',
          confidence: 0.85,
          extractedBy: 'pattern',
          sourceText: seg.text,
          createdAt: now,
          updatedAt: now,
          completedAt: null,
        });
      }

      for (const pattern of REQUEST_PATTERNS) {
        const match = seg.text.match(pattern);
        if (!match?.[1]) continue;
        const task = cleanTaskText(match[1]);
        if (task.length < 5) continue;
        const deadline = findDeadlineNear(seg.text, baseTimestamp);
        const dueDate = deadline?.dueDate ?? null;
        raw.push({
          id: ulid(),
          conversationId,
          task,
          owner: isUser ? 'other' : 'user',
          ownerName: isUser ? 'Other' : (seg.speakerName ?? 'Unknown'),
          assigneeName: isUser ? null : 'You',
          dueDate,
          dueDateSource: deadline?.source ?? null,
          priority: computePriority(dueDate),
          status: 'pending',
          confidence: 0.78,
          extractedBy: 'pattern',
          sourceText: seg.text,
          createdAt: now,
          updatedAt: now,
          completedAt: null,
        });
      }

      for (const pattern of REMINDER_PATTERNS) {
        const match = seg.text.match(pattern);
        if (!match?.[1]) continue;
        const task = cleanTaskText(match[1]);
        if (task.length < 5) continue;
        const deadline = findDeadlineNear(seg.text, baseTimestamp);
        const dueDate = deadline?.dueDate ?? null;
        raw.push({
          id: ulid(),
          conversationId,
          task,
          owner: 'user',
          ownerName: seg.speakerName ?? 'Unknown',
          assigneeName: null,
          dueDate,
          dueDateSource: deadline?.source ?? null,
          priority: computePriority(dueDate),
          status: 'pending',
          confidence: 0.90,
          extractedBy: 'pattern',
          sourceText: seg.text,
          createdAt: now,
          updatedAt: now,
          completedAt: null,
        });
      }
    }

    return this.deduplicate(raw);
  }

  private deduplicate(items: ActionItem[]): ActionItem[] {
    const result: ActionItem[] = [];
    for (const item of items) {
      const duplicate = result.find(
        existing => normalizedLevenshtein(existing.task, item.task) < 0.4,
      );
      if (duplicate) {
        if (item.confidence > duplicate.confidence) {
          const idx = result.indexOf(duplicate);
          result[idx] = item;
        }
      } else {
        result.push(item);
      }
    }
    return result;
  }

  private extractTopics(segments: Segment[]): string[] {
    const freq = new Map<string, number>();
    for (const seg of segments) {
      const words = seg.text.split(/\s+/);
      for (const raw of words) {
        const word = raw.replace(/[^a-zA-Z]/g, '').toLowerCase();
        if (word.length <= 3) continue;
        if (STOP_WORDS.has(word)) continue;
        freq.set(word, (freq.get(word) ?? 0) + 1);
      }
    }
    return [...freq.entries()]
      .filter(([_, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word[0].toUpperCase() + word.slice(1));
  }

  private extractDecisions(segments: Segment[]): string[] {
    const decisions: string[] = [];
    for (const seg of segments) {
      const sentences = seg.text.split(/[.!?]+/).filter(Boolean);
      for (const sentence of sentences) {
        for (const pattern of DECISION_PATTERNS) {
          if (pattern.test(sentence)) {
            const cleaned = sentence.trim();
            if (cleaned.length > 10) {
              decisions.push(cleaned[0].toUpperCase() + cleaned.slice(1));
            }
          }
        }
      }
    }
    return decisions;
  }
}

export const extractor = new ActionItemExtractor();
