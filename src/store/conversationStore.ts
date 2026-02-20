import { create } from 'zustand';
import {
  Conversation,
  ActionItem,
  Person,
  Briefing,
  Segment,
  FollowUp,
} from '../types';
import {
  mockConversations,
  mockActionItems,
  mockPeople,
  mockBriefing,
  mockSegments,
  mockFollowUps,
} from '../services/mockData';

interface ConversationStore {
  conversations: Conversation[];
  segments: Record<string, Segment[]>;
  actionItems: ActionItem[];
  people: Person[];
  briefing: Briefing | null;
  followUps: FollowUp[];

  addConversation: (c: Conversation) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  addSegment: (conversationId: string, segment: Segment) => void;
  addActionItem: (item: ActionItem) => void;
  updateActionItem: (id: string, updates: Partial<ActionItem>) => void;
  completeActionItem: (id: string) => void;
  dismissActionItem: (id: string) => void;
  addPerson: (person: Person) => void;
  updatePerson: (id: string, updates: Partial<Person>) => void;
  setBriefing: (briefing: Briefing) => void;
  getConversationsForDate: (date: string) => Conversation[];
  getPendingActionItems: () => ActionItem[];
  getOverdueActionItems: () => ActionItem[];
}

export const useConversationStore = create<ConversationStore>((set, get) => ({
  conversations: mockConversations,
  segments: mockSegments,
  actionItems: mockActionItems,
  people: mockPeople,
  briefing: mockBriefing,
  followUps: mockFollowUps,

  addConversation: (c) =>
    set((state) => ({ conversations: [...state.conversations, c] })),

  updateConversation: (id, updates) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, ...updates } : c,
      ),
    })),

  addSegment: (conversationId, segment) =>
    set((state) => ({
      segments: {
        ...state.segments,
        [conversationId]: [
          ...(state.segments[conversationId] ?? []),
          segment,
        ],
      },
    })),

  addActionItem: (item) =>
    set((state) => ({ actionItems: [...state.actionItems, item] })),

  updateActionItem: (id, updates) =>
    set((state) => ({
      actionItems: state.actionItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item,
      ),
    })),

  completeActionItem: (id) =>
    set((state) => ({
      actionItems: state.actionItems.map((item) =>
        item.id === id
          ? { ...item, status: 'done' as const, completedAt: Date.now() }
          : item,
      ),
    })),

  dismissActionItem: (id) =>
    set((state) => ({
      actionItems: state.actionItems.map((item) =>
        item.id === id ? { ...item, status: 'dismissed' as const } : item,
      ),
    })),

  addPerson: (person) =>
    set((state) => ({ people: [...state.people, person] })),

  updatePerson: (id, updates) =>
    set((state) => ({
      people: state.people.map((p) =>
        p.id === id ? { ...p, ...updates } : p,
      ),
    })),

  setBriefing: (briefing) => set({ briefing }),

  getConversationsForDate: (date) =>
    get().conversations.filter((c) => {
      const d = new Date(c.startedAt ?? c.createdAt ?? 0);
      return d.toISOString().split('T')[0] === date;
    }),

  getPendingActionItems: () =>
    get().actionItems.filter((item) => item.status === 'pending'),

  getOverdueActionItems: () => {
    const now = Date.now();
    return get().actionItems.filter(
      (item) =>
        item.status === 'pending' && item.dueAt != null && item.dueAt < now,
    );
  },
}));
