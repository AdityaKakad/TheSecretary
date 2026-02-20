import React, { useState } from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mic, Circle, CircleDot } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useSettingsStore } from '../store/settingsStore';

const TONE_OPTIONS: { key: 'professional' | 'casual' | 'brief'; label: string }[] = [
  { key: 'professional', label: 'Professional' },
  { key: 'casual', label: 'Casual' },
  { key: 'brief', label: 'Brief' },
];

const ENROLLMENT_SENTENCES = [
  'The quick brown fox jumps over the lazy dog near the river bank.',
  'She sells seashells by the seashore every Sunday morning.',
  'Please call Stella and ask her to bring these things from the store.',
];

function ProgressBar({ progress }: { progress: number }) {
  return (
    <View className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
      <View
        className="h-full bg-slate-600 rounded-full"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
    </View>
  );
}

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <View className="flex-row items-center justify-center gap-2 py-4">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          className={`h-2 rounded-full ${i === current ? 'w-6 bg-slate-600' : 'w-2 bg-gray-300'}`}
        />
      ))}
    </View>
  );
}

function PermissionsStep({ onGrant, onSkip }: { onGrant: () => void; onSkip: () => void }) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-8">
        <Mic size={36} color="#9ca3af" />
      </View>
      <Text className="text-2xl font-semibold text-gray-900 text-center mb-3">
        TheSecretary needs microphone access
      </Text>
      <Text className="text-base text-gray-500 text-center leading-relaxed mb-10">
        All audio is processed entirely on your device. Nothing is recorded or uploaded
        without your knowledge.
      </Text>
      <Pressable
        onPress={onGrant}
        className="w-full bg-slate-600 rounded-lg h-12 items-center justify-center mb-3"
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <Text className="text-white text-base font-medium">Grant Microphone Access</Text>
      </Pressable>
      <Pressable onPress={onSkip} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
        <Text className="text-sm text-gray-500">Skip for now</Text>
      </Pressable>
    </View>
  );
}

function VoiceEnrollmentStep({ onSkip, onNext }: { onSkip: () => void; onNext: () => void }) {
  const [completedCount] = useState(0);
  const progress = completedCount / ENROLLMENT_SENTENCES.length;

  return (
    <View className="flex-1 px-6 pt-16">
      <View className="flex-row items-end justify-center gap-1 mb-8 h-12">
        {[12, 20, 28, 36, 28, 20, 16, 24, 32, 24, 16, 12].map((h, i) => (
          <View
            key={i}
            className="w-1.5 rounded-full bg-gray-300"
            style={{ height: h }}
          />
        ))}
      </View>

      <Text className="text-2xl font-semibold text-gray-900 text-center mb-6">
        Speak these sentences
      </Text>

      <View className="gap-4 mb-8">
        {ENROLLMENT_SENTENCES.map((sentence, idx) => (
          <View key={idx} className="flex-row gap-3">
            <Text className="text-sm font-medium text-gray-400 mt-0.5">{idx + 1}.</Text>
            <Text
              className={`text-sm flex-1 leading-relaxed ${
                idx < completedCount ? 'text-gray-400' : 'text-gray-700'
              }`}
            >
              {sentence}
            </Text>
          </View>
        ))}
      </View>

      <ProgressBar progress={progress} />
      <Text className="text-xs text-gray-400 text-center mt-2">
        {completedCount} of {ENROLLMENT_SENTENCES.length} complete
      </Text>

      <View className="flex-1" />

      <Pressable
        onPress={onNext}
        className="w-full bg-slate-600 rounded-lg h-12 items-center justify-center mb-3"
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <Text className="text-white text-base font-medium">Continue</Text>
      </Pressable>
      <Pressable
        onPress={onSkip}
        className="items-center mb-4"
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <Text className="text-sm text-gray-500">Skip enrollment</Text>
      </Pressable>
    </View>
  );
}

function PreferencesStep({ onFinish }: { onFinish: () => void }) {
  const settings = useSettingsStore();

  return (
    <View className="flex-1 px-6 pt-16">
      <Text className="text-2xl font-semibold text-gray-900 text-center mb-8">
        Set your preferences
      </Text>

      <View className="gap-6">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-gray-900">Evening briefing</Text>
          <Text className="text-sm text-gray-500">{settings.eveningBriefingTime}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-gray-900">Morning briefing</Text>
          <Text className="text-sm text-gray-500">{settings.morningBriefingTime}</Text>
        </View>

        <View>
          <Text className="text-sm text-gray-900 mb-3">Briefing tone</Text>
          <View className="flex-row gap-2">
            {TONE_OPTIONS.map((opt) => {
              const active = settings.briefingTone === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => settings.updateSetting('briefingTone', opt.key)}
                  className="flex-row items-center gap-2 flex-1 py-2 justify-center"
                >
                  {active ? (
                    <CircleDot size={18} color="#475569" />
                  ) : (
                    <Circle size={18} color="#d1d5db" />
                  )}
                  <Text
                    className={`text-sm ${active ? 'text-gray-900 font-medium' : 'text-gray-600'}`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-gray-900">Cloud sync</Text>
          <Switch
            value={settings.cloudSyncEnabled}
            onValueChange={(v) => settings.updateSetting('cloudSyncEnabled', v)}
            trackColor={{ false: '#d1d5db', true: '#475569' }}
            thumbColor="#ffffff"
          />
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={onFinish}
        className="w-full bg-slate-600 rounded-lg h-12 items-center justify-center mb-6"
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <Text className="text-white text-base font-medium">Get Started</Text>
      </Pressable>
    </View>
  );
}

export default function OnboardingScreen() {
  const [currentStep, setCurrentStep] = useState(0);
  const navigation = useNavigation();
  const { completeOnboarding } = useSettingsStore();

  const handleFinish = () => {
    completeOnboarding();
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StepDots current={currentStep} total={3} />

      {currentStep === 0 && (
        <PermissionsStep
          onGrant={() => setCurrentStep(1)}
          onSkip={() => setCurrentStep(1)}
        />
      )}
      {currentStep === 1 && (
        <VoiceEnrollmentStep
          onSkip={() => setCurrentStep(2)}
          onNext={() => setCurrentStep(2)}
        />
      )}
      {currentStep === 2 && <PreferencesStep onFinish={handleFinish} />}
    </SafeAreaView>
  );
}
