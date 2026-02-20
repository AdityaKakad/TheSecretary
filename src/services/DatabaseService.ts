import {
  Conversation,
  Segment,
  ActionItem,
  Person,
  Briefing,
} from '../types';
import { ulid } from '../utils/ulid';

let QuickSQLite: any = null;
try {
  QuickSQLite = require('react-native-quick-sqlite').QuickSQLite;
} catch {
  // Native module not available — fallback will be used
}

const DB_NAME = 'thesecretary.db';
const DB_KEY = 'thesecretary_default_key';

const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  start_time INTEGER NOT NULL,
  end_time INTEGER,
  duration_seconds INTEGER DEFAULT 0,
  speaker_count INTEGER DEFAULT 0,
  segment_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  topics TEXT DEFAULT '[]',
  summary TEXT,
  cloud_enriched INTEGER DEFAULT 0,
  location_label TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS segments (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  segment_index INTEGER NOT NULL,
  speaker_id TEXT NOT NULL,
  speaker_name TEXT,
  person_id TEXT,
  text TEXT NOT NULL,
  start_time INTEGER NOT NULL,
  end_time INTEGER NOT NULL,
  confidence REAL DEFAULT 0,
  is_final INTEGER DEFAULT 1,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);

CREATE TABLE IF NOT EXISTS action_items (
  id TEXT PRIMARY KEY,
  conversation_id TEXT,
  task TEXT NOT NULL,
  owner TEXT DEFAULT 'user',
  owner_name TEXT DEFAULT '',
  assignee_name TEXT,
  due_date TEXT,
  due_date_source TEXT,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'pending',
  confidence REAL DEFAULT 0,
  extracted_by TEXT DEFAULT 'pattern',
  source_text TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id)
);

CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT,
  aliases TEXT DEFAULT '[]',
  inferred_role TEXT,
  relationship TEXT,
  interaction_count INTEGER DEFAULT 0,
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  notes TEXT,
  status TEXT DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS speaker_embeddings (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL,
  embedding BLOB NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (person_id) REFERENCES people(id)
);

CREATE TABLE IF NOT EXISTS briefings (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  headline TEXT,
  summary TEXT,
  stats TEXT DEFAULT '{}',
  top_actions TEXT DEFAULT '[]',
  follow_ups TEXT DEFAULT '[]',
  morning_preview TEXT,
  patterns TEXT DEFAULT '[]',
  conversation_ids TEXT DEFAULT '[]',
  generated_by TEXT DEFAULT 'on-device',
  generated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload TEXT,
  created_at INTEGER NOT NULL,
  synced_at INTEGER
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

function conversationToRow(c: Conversation) {
  return {
    id: c.id,
    start_time: c.startTime,
    end_time: c.endTime,
    duration_seconds: c.durationSeconds,
    speaker_count: c.speakerCount,
    segment_count: c.segmentCount,
    status: c.status,
    topics: JSON.stringify(c.topics),
    summary: c.summary,
    cloud_enriched: c.cloudEnriched ? 1 : 0,
    location_label: c.locationLabel,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  };
}

function rowToConversation(row: any): Conversation {
  return {
    id: row.id,
    startTime: row.start_time,
    endTime: row.end_time,
    durationSeconds: row.duration_seconds,
    speakerCount: row.speaker_count,
    segmentCount: row.segment_count,
    status: row.status,
    topics: JSON.parse(row.topics || '[]'),
    summary: row.summary,
    cloudEnriched: !!row.cloud_enriched,
    locationLabel: row.location_label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function segmentToRow(s: Segment) {
  return {
    id: s.id,
    conversation_id: s.conversationId,
    segment_index: s.segmentIndex,
    speaker_id: s.speakerId,
    speaker_name: s.speakerName,
    person_id: s.personId,
    text: s.text,
    start_time: s.startTime,
    end_time: s.endTime,
    confidence: s.confidence,
    is_final: s.isFinal ? 1 : 0,
  };
}

function rowToSegment(row: any): Segment {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    segmentIndex: row.segment_index,
    speakerId: row.speaker_id,
    speakerName: row.speaker_name,
    personId: row.person_id,
    text: row.text,
    startTime: row.start_time,
    endTime: row.end_time,
    confidence: row.confidence,
    isFinal: !!row.is_final,
  };
}

function actionItemToRow(a: ActionItem) {
  return {
    id: a.id,
    conversation_id: a.conversationId,
    task: a.task,
    owner: a.owner,
    owner_name: a.ownerName,
    assignee_name: a.assigneeName,
    due_date: a.dueDate,
    due_date_source: a.dueDateSource,
    priority: a.priority,
    status: a.status,
    confidence: a.confidence,
    extracted_by: a.extractedBy,
    source_text: a.sourceText,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
    completed_at: a.completedAt,
  };
}

function rowToActionItem(row: any): ActionItem {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    task: row.task,
    owner: row.owner,
    ownerName: row.owner_name,
    assigneeName: row.assignee_name,
    dueDate: row.due_date,
    dueDateSource: row.due_date_source,
    priority: row.priority,
    status: row.status,
    confidence: row.confidence,
    extractedBy: row.extracted_by,
    sourceText: row.source_text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
  };
}

function personToRow(p: Person) {
  return {
    id: p.id,
    name: p.name,
    aliases: JSON.stringify(p.aliases),
    inferred_role: p.inferredRole,
    relationship: p.relationship,
    interaction_count: p.interactionCount,
    first_seen_at: p.firstSeenAt,
    last_seen_at: p.lastSeenAt,
    notes: p.notes,
    status: p.status,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function rowToPerson(row: any): Person {
  return {
    id: row.id,
    name: row.name,
    aliases: JSON.parse(row.aliases || '[]'),
    inferredRole: row.inferred_role,
    relationship: row.relationship,
    interactionCount: row.interaction_count,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function briefingToRow(b: Briefing) {
  return {
    id: b.id,
    date: b.date,
    type: b.type,
    headline: b.headline,
    summary: b.summary,
    stats: JSON.stringify(b.stats),
    top_actions: JSON.stringify(b.topActions),
    follow_ups: JSON.stringify(b.followUps),
    morning_preview: b.morningPreview,
    patterns: JSON.stringify(b.patterns),
    conversation_ids: JSON.stringify(b.conversationIds),
    generated_by: b.generatedBy,
    generated_at: b.generatedAt,
  };
}

function rowToBriefing(row: any): Briefing {
  return {
    id: row.id,
    date: row.date,
    type: row.type,
    headline: row.headline,
    summary: row.summary,
    stats: JSON.parse(row.stats || '{}'),
    topActions: JSON.parse(row.top_actions || '[]'),
    followUps: JSON.parse(row.follow_ups || '[]'),
    morningPreview: row.morning_preview,
    patterns: JSON.parse(row.patterns || '[]'),
    conversationIds: JSON.parse(row.conversation_ids || '[]'),
    generatedBy: row.generated_by,
    generatedAt: row.generated_at,
  };
}

class DatabaseService {
  private db: any = null;
  private initialized = false;
  private useFallback = false;

  private fallbackConversations = new Map<string, Conversation>();
  private fallbackSegments = new Map<string, Segment[]>();
  private fallbackActionItems = new Map<string, ActionItem>();
  private fallbackPeople = new Map<string, Person>();
  private fallbackBriefings = new Map<string, Briefing>();
  private fallbackSyncQueue = new Map<string, any>();
  private fallbackSettings = new Map<string, string>();

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      if (!QuickSQLite) throw new Error('Module not available');

      QuickSQLite.open(DB_NAME);
      this.db = DB_NAME;

      try {
        this.execute(`PRAGMA key = '${DB_KEY}'`);
      } catch {
        // SQLCipher key pragma may not be supported in all builds
      }

      const statements = CREATE_TABLES.split(';')
        .map(s => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        this.execute(stmt);
      }

      this.useFallback = false;
    } catch {
      console.warn('[DatabaseService] Native SQLite not available, using in-memory fallback');
      this.useFallback = true;
    }

    this.initialized = true;
  }

  private execute(sql: string, params?: any[]): any {
    if (!QuickSQLite) throw new Error('SQLite not available');
    return QuickSQLite.executeSql(this.db, sql, params);
  }

  private query(sql: string, params?: any[]): any[] {
    const result = this.execute(sql, params);
    return result?.rows?._array ?? result?.rows ?? [];
  }

  // --- Conversations ---

  async insertConversation(c: Conversation): Promise<void> {
    if (this.useFallback) {
      this.fallbackConversations.set(c.id, c);
      return;
    }
    const r = conversationToRow(c);
    this.execute(
      `INSERT OR REPLACE INTO conversations (id, start_time, end_time, duration_seconds, speaker_count, segment_count, status, topics, summary, cloud_enriched, location_label, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.start_time, r.end_time, r.duration_seconds, r.speaker_count, r.segment_count, r.status, r.topics, r.summary, r.cloud_enriched, r.location_label, r.created_at, r.updated_at],
    );
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<void> {
    if (this.useFallback) {
      const existing = this.fallbackConversations.get(id);
      if (existing) this.fallbackConversations.set(id, { ...existing, ...updates, updatedAt: Date.now() });
      return;
    }
    const current = await this.getConversation(id);
    if (!current) return;
    const merged = { ...current, ...updates, updatedAt: Date.now() };
    await this.insertConversation(merged);
  }

  async getConversation(id: string): Promise<Conversation | null> {
    if (this.useFallback) {
      return this.fallbackConversations.get(id) ?? null;
    }
    const rows = this.query('SELECT * FROM conversations WHERE id = ?', [id]);
    return rows.length > 0 ? rowToConversation(rows[0]) : null;
  }

  async getConversationsForDate(date: string): Promise<Conversation[]> {
    if (this.useFallback) {
      return [...this.fallbackConversations.values()].filter(c => {
        const d = new Date(c.startTime).toISOString().split('T')[0];
        return d === date;
      });
    }
    const dayStart = new Date(date).getTime();
    const dayEnd = dayStart + 86400000;
    const rows = this.query(
      'SELECT * FROM conversations WHERE start_time >= ? AND start_time < ? ORDER BY start_time DESC',
      [dayStart, dayEnd],
    );
    return rows.map(rowToConversation);
  }

  async getAllConversations(limit = 50, offset = 0): Promise<Conversation[]> {
    if (this.useFallback) {
      return [...this.fallbackConversations.values()]
        .sort((a, b) => b.startTime - a.startTime)
        .slice(offset, offset + limit);
    }
    const rows = this.query(
      'SELECT * FROM conversations ORDER BY start_time DESC LIMIT ? OFFSET ?',
      [limit, offset],
    );
    return rows.map(rowToConversation);
  }

  async deleteConversation(id: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackConversations.delete(id);
      return;
    }
    this.execute('DELETE FROM conversations WHERE id = ?', [id]);
  }

  // --- Segments ---

  async insertSegment(s: Segment): Promise<void> {
    if (this.useFallback) {
      const list = this.fallbackSegments.get(s.conversationId) ?? [];
      list.push(s);
      this.fallbackSegments.set(s.conversationId, list);
      return;
    }
    const r = segmentToRow(s);
    this.execute(
      `INSERT OR REPLACE INTO segments (id, conversation_id, segment_index, speaker_id, speaker_name, person_id, text, start_time, end_time, confidence, is_final)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.conversation_id, r.segment_index, r.speaker_id, r.speaker_name, r.person_id, r.text, r.start_time, r.end_time, r.confidence, r.is_final],
    );
  }

  async getSegmentsForConversation(conversationId: string): Promise<Segment[]> {
    if (this.useFallback) {
      return this.fallbackSegments.get(conversationId) ?? [];
    }
    const rows = this.query(
      'SELECT * FROM segments WHERE conversation_id = ? ORDER BY segment_index ASC',
      [conversationId],
    );
    return rows.map(rowToSegment);
  }

  // --- Action Items ---

  async insertActionItem(item: ActionItem): Promise<void> {
    if (this.useFallback) {
      this.fallbackActionItems.set(item.id, item);
      return;
    }
    const r = actionItemToRow(item);
    this.execute(
      `INSERT OR REPLACE INTO action_items (id, conversation_id, task, owner, owner_name, assignee_name, due_date, due_date_source, priority, status, confidence, extracted_by, source_text, created_at, updated_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.conversation_id, r.task, r.owner, r.owner_name, r.assignee_name, r.due_date, r.due_date_source, r.priority, r.status, r.confidence, r.extracted_by, r.source_text, r.created_at, r.updated_at, r.completed_at],
    );
  }

  async updateActionItem(id: string, updates: Partial<ActionItem>): Promise<void> {
    if (this.useFallback) {
      const existing = this.fallbackActionItems.get(id);
      if (existing) this.fallbackActionItems.set(id, { ...existing, ...updates, updatedAt: Date.now() });
      return;
    }
    const rows = this.query('SELECT * FROM action_items WHERE id = ?', [id]);
    if (rows.length === 0) return;
    const current = rowToActionItem(rows[0]);
    const merged = { ...current, ...updates, updatedAt: Date.now() };
    await this.insertActionItem(merged);
  }

  async getPendingActionItems(): Promise<ActionItem[]> {
    if (this.useFallback) {
      return [...this.fallbackActionItems.values()].filter(a => a.status === 'pending');
    }
    const rows = this.query(
      "SELECT * FROM action_items WHERE status = 'pending' ORDER BY created_at DESC",
    );
    return rows.map(rowToActionItem);
  }

  async getActionItemsForConversation(conversationId: string): Promise<ActionItem[]> {
    if (this.useFallback) {
      return [...this.fallbackActionItems.values()].filter(a => a.conversationId === conversationId);
    }
    const rows = this.query(
      'SELECT * FROM action_items WHERE conversation_id = ? ORDER BY created_at ASC',
      [conversationId],
    );
    return rows.map(rowToActionItem);
  }

  async getOverdueActionItems(): Promise<ActionItem[]> {
    if (this.useFallback) {
      const today = new Date().toISOString().split('T')[0];
      return [...this.fallbackActionItems.values()].filter(
        a => a.status === 'pending' && a.dueDate != null && a.dueDate < today,
      );
    }
    const today = new Date().toISOString().split('T')[0];
    const rows = this.query(
      "SELECT * FROM action_items WHERE status = 'pending' AND due_date IS NOT NULL AND due_date < ? ORDER BY due_date ASC",
      [today],
    );
    return rows.map(rowToActionItem);
  }

  async getAllActionItems(): Promise<ActionItem[]> {
    if (this.useFallback) {
      return [...this.fallbackActionItems.values()].sort((a, b) => b.createdAt - a.createdAt);
    }
    const rows = this.query('SELECT * FROM action_items ORDER BY created_at DESC');
    return rows.map(rowToActionItem);
  }

  // --- People ---

  async insertPerson(p: Person): Promise<void> {
    if (this.useFallback) {
      this.fallbackPeople.set(p.id, p);
      return;
    }
    const r = personToRow(p);
    this.execute(
      `INSERT OR REPLACE INTO people (id, name, aliases, inferred_role, relationship, interaction_count, first_seen_at, last_seen_at, notes, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.name, r.aliases, r.inferred_role, r.relationship, r.interaction_count, r.first_seen_at, r.last_seen_at, r.notes, r.status, r.created_at, r.updated_at],
    );
  }

  async updatePerson(id: string, updates: Partial<Person>): Promise<void> {
    if (this.useFallback) {
      const existing = this.fallbackPeople.get(id);
      if (existing) this.fallbackPeople.set(id, { ...existing, ...updates, updatedAt: Date.now() });
      return;
    }
    const current = await this.getPerson(id);
    if (!current) return;
    const merged = { ...current, ...updates, updatedAt: Date.now() };
    await this.insertPerson(merged);
  }

  async getPerson(id: string): Promise<Person | null> {
    if (this.useFallback) {
      return this.fallbackPeople.get(id) ?? null;
    }
    const rows = this.query('SELECT * FROM people WHERE id = ?', [id]);
    return rows.length > 0 ? rowToPerson(rows[0]) : null;
  }

  async getAllPeople(): Promise<Person[]> {
    if (this.useFallback) {
      return [...this.fallbackPeople.values()].filter(p => p.status === 'active');
    }
    const rows = this.query("SELECT * FROM people WHERE status = 'active' ORDER BY name ASC");
    return rows.map(rowToPerson);
  }

  async getRecentPeople(limit: number): Promise<Person[]> {
    if (this.useFallback) {
      return [...this.fallbackPeople.values()]
        .filter(p => p.status === 'active')
        .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
        .slice(0, limit);
    }
    const rows = this.query(
      "SELECT * FROM people WHERE status = 'active' ORDER BY last_seen_at DESC LIMIT ?",
      [limit],
    );
    return rows.map(rowToPerson);
  }

  // --- Briefings ---

  async insertBriefing(b: Briefing): Promise<void> {
    if (this.useFallback) {
      this.fallbackBriefings.set(`${b.date}_${b.type}`, b);
      return;
    }
    const r = briefingToRow(b);
    this.execute(
      `INSERT OR REPLACE INTO briefings (id, date, type, headline, summary, stats, top_actions, follow_ups, morning_preview, patterns, conversation_ids, generated_by, generated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.date, r.type, r.headline, r.summary, r.stats, r.top_actions, r.follow_ups, r.morning_preview, r.patterns, r.conversation_ids, r.generated_by, r.generated_at],
    );
  }

  async getBriefingForDate(date: string, type: string): Promise<Briefing | null> {
    if (this.useFallback) {
      return this.fallbackBriefings.get(`${date}_${type}`) ?? null;
    }
    const rows = this.query(
      'SELECT * FROM briefings WHERE date = ? AND type = ? LIMIT 1',
      [date, type],
    );
    return rows.length > 0 ? rowToBriefing(rows[0]) : null;
  }

  async getBriefingHistory(limit: number): Promise<Briefing[]> {
    if (this.useFallback) {
      return [...this.fallbackBriefings.values()]
        .sort((a, b) => b.generatedAt - a.generatedAt)
        .slice(0, limit);
    }
    const rows = this.query(
      'SELECT * FROM briefings ORDER BY generated_at DESC LIMIT ?',
      [limit],
    );
    return rows.map(rowToBriefing);
  }

  // --- Sync Queue ---

  async addToSyncQueue(entityType: string, entityId: string, operation: string, payload: any): Promise<void> {
    const id = ulid();
    const now = Date.now();
    if (this.useFallback) {
      this.fallbackSyncQueue.set(id, { id, entityType, entityId, operation, payload, createdAt: now, syncedAt: null });
      return;
    }
    this.execute(
      'INSERT INTO sync_queue (id, entity_type, entity_id, operation, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, entityType, entityId, operation, JSON.stringify(payload), now],
    );
  }

  async getPendingSyncItems(): Promise<any[]> {
    if (this.useFallback) {
      return [...this.fallbackSyncQueue.values()].filter(s => s.syncedAt == null);
    }
    return this.query('SELECT * FROM sync_queue WHERE synced_at IS NULL ORDER BY created_at ASC');
  }

  async markSynced(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const now = Date.now();
    if (this.useFallback) {
      for (const id of ids) {
        const item = this.fallbackSyncQueue.get(id);
        if (item) item.syncedAt = now;
      }
      return;
    }
    const placeholders = ids.map(() => '?').join(',');
    this.execute(
      `UPDATE sync_queue SET synced_at = ? WHERE id IN (${placeholders})`,
      [now, ...ids],
    );
  }

  // --- Settings ---

  async getSetting(key: string): Promise<string | null> {
    if (this.useFallback) {
      return this.fallbackSettings.get(key) ?? null;
    }
    const rows = this.query('SELECT value FROM settings WHERE key = ?', [key]);
    return rows.length > 0 ? rows[0].value : null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackSettings.set(key, value);
      return;
    }
    this.execute(
      'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)',
      [key, value, Date.now()],
    );
  }

  // --- Data Management ---

  async deleteAllData(): Promise<void> {
    if (this.useFallback) {
      this.fallbackConversations.clear();
      this.fallbackSegments.clear();
      this.fallbackActionItems.clear();
      this.fallbackPeople.clear();
      this.fallbackBriefings.clear();
      this.fallbackSyncQueue.clear();
      this.fallbackSettings.clear();
      return;
    }
    const tables = ['segments', 'action_items', 'speaker_embeddings', 'briefings', 'sync_queue', 'settings', 'people', 'conversations'];
    for (const table of tables) {
      this.execute(`DELETE FROM ${table}`);
    }
  }

  async deleteConversationCascade(conversationId: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackConversations.delete(conversationId);
      this.fallbackSegments.delete(conversationId);
      for (const [id, item] of this.fallbackActionItems) {
        if (item.conversationId === conversationId) this.fallbackActionItems.delete(id);
      }
      return;
    }
    this.execute('DELETE FROM segments WHERE conversation_id = ?', [conversationId]);
    this.execute('DELETE FROM action_items WHERE conversation_id = ?', [conversationId]);
    this.execute('DELETE FROM conversations WHERE id = ?', [conversationId]);
  }
}

export const db = new DatabaseService();
