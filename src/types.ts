export interface Conversation {
  id: string;
  startTime: number;
  endTime: number | null;
  durationSeconds: number;
  speakerCount: number;
  segmentCount: number;
  status: 'active' | 'ended' | 'deleted';
  topics: string[];
  summary: string | null;
  cloudEnriched: boolean;
  locationLabel: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface Segment {
  id: string;
  conversationId: string;
  segmentIndex: number;
  speakerId: string;
  speakerName: string | null;
  personId: string | null;
  text: string;
  startTime: number;
  endTime: number;
  confidence: number;
  isFinal: boolean;
}

export interface ActionItem {
  id: string;
  conversationId: string | null;
  task: string;
  owner: 'user' | 'other';
  ownerName: string;
  assigneeName: string | null;
  dueDate: string | null;
  dueDateSource: 'explicit' | 'inferred' | null;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'done' | 'dismissed';
  confidence: number;
  extractedBy: 'pattern' | 'llm_ondevice' | 'llm_cloud';
  sourceText: string | null;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export interface Person {
  id: string;
  name: string | null;
  aliases: string[];
  inferredRole: string | null;
  relationship: string | null;
  interactionCount: number;
  firstSeenAt: number;
  lastSeenAt: number;
  notes: string | null;
  status: 'active' | 'merged' | 'deleted';
  createdAt: number;
  updatedAt: number;
}

export interface Briefing {
  id: string;
  date: string;
  type: 'evening' | 'morning';
  headline: string | null;
  summary: string | null;
  stats: {
    conversations: number;
    people: number;
    actionItems: number;
    totalMinutes: number;
  };
  topActions: ActionItem[];
  followUps: FollowUp[];
  morningPreview: string | null;
  patterns: string[];
  conversationIds: string[];
  generatedBy: 'on-device' | 'cloud';
  generatedAt: number;
}

export interface FollowUp {
  description: string;
  personName: string;
  dueDate: string | null;
  conversationId: string;
}

export type RecordingState = 'IDLE' | 'BUFFERING' | 'RECORDING' | 'PROCESSING' | 'PAUSED';

export type PipelineEvent =
  | { type: 'STATE_CHANGE'; state: RecordingState; timestamp: number }
  | { type: 'CONVERSATION_START'; conversationId: string; timestamp: number }
  | { type: 'CONVERSATION_END'; conversationId: string; durationSeconds: number; speakerCount: number; segmentCount: number; timestamp: number }
  | { type: 'SEGMENT'; conversationId: string; segmentIndex: number; text: string; speakerId: string; speakerName: string | null; startTime: number; endTime: number; confidence: number; isFinal: boolean; timestamp: number };
