import { create } from 'zustand';
import { RecordingState } from '../types';

interface RecordingStore {
  recordingState: RecordingState;
  activeConversationId: string | null;
  sessionStartedAt: number | null;
  conversationsCapturedToday: number;

  setRecordingState: (state: RecordingState) => void;
  startSession: () => void;
  stopSession: () => void;
  startConversation: (id: string) => void;
  endConversation: () => void;
  pause: () => void;
  resume: () => void;
}

export const useRecordingStore = create<RecordingStore>((set) => ({
  recordingState: 'IDLE',
  activeConversationId: null,
  sessionStartedAt: null,
  conversationsCapturedToday: 0,

  setRecordingState: (state) => set({ recordingState: state }),

  startSession: () =>
    set({ sessionStartedAt: Date.now(), recordingState: 'IDLE' }),

  stopSession: () =>
    set({
      recordingState: 'IDLE',
      activeConversationId: null,
      sessionStartedAt: null,
      conversationsCapturedToday: 0,
    }),

  startConversation: (id) =>
    set({ activeConversationId: id, recordingState: 'RECORDING' }),

  endConversation: () =>
    set((state) => ({
      activeConversationId: null,
      recordingState: 'IDLE',
      conversationsCapturedToday: state.conversationsCapturedToday + 1,
    })),

  pause: () => set({ recordingState: 'PAUSED' }),

  resume: () => set({ recordingState: 'IDLE' }),
}));
