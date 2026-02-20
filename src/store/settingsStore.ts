import { create } from 'zustand';

interface SettingsStore {
  recordingAutoStart: boolean;
  recordingStartTime: string;
  recordingStopTime: string;
  eveningBriefingTime: string;
  morningBriefingTime: string;
  briefingTone: 'professional' | 'casual' | 'brief';
  cloudSyncEnabled: boolean;
  audioRetention: 'never' | '1d' | '7d' | 'forever';
  autoCreateReminders: boolean;
  onboardingCompleted: boolean;
  voiceEnrolled: boolean;

  updateSetting: <K extends keyof SettingsState>(
    key: K,
    value: SettingsState[K],
  ) => void;
  completeOnboarding: () => void;
  completeVoiceEnrollment: () => void;
  resetSettings: () => void;
}

type SettingsState = Omit<
  SettingsStore,
  'updateSetting' | 'completeOnboarding' | 'completeVoiceEnrollment' | 'resetSettings'
>;

const defaultSettings: SettingsState = {
  recordingAutoStart: false,
  recordingStartTime: '09:00',
  recordingStopTime: '18:00',
  eveningBriefingTime: '18:30',
  morningBriefingTime: '08:00',
  briefingTone: 'professional',
  cloudSyncEnabled: false,
  audioRetention: 'never',
  autoCreateReminders: false,
  onboardingCompleted: false,
  voiceEnrolled: false,
};

export const useSettingsStore = create<SettingsStore>((set) => ({
  ...defaultSettings,

  updateSetting: (key, value) => set({ [key]: value }),

  completeOnboarding: () => set({ onboardingCompleted: true }),

  completeVoiceEnrollment: () => set({ voiceEnrolled: true }),

  resetSettings: () => set(defaultSettings),
}));
