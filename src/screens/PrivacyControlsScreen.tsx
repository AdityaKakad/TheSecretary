import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Circle, CircleDot, Shield } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useSettingsStore } from '../store/settingsStore';
import SectionHeader from '../components/SectionHeader';

const RETENTION_OPTIONS: { key: 'never' | '1d' | '7d' | 'forever'; label: string }[] = [
  { key: 'never', label: 'Never save' },
  { key: '1d', label: '1 day' },
  { key: '7d', label: '7 days' },
  { key: 'forever', label: 'Forever' },
];

function DeleteRow({
  label,
  onPress,
  danger,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      className="flex-row items-center justify-between px-4 py-3"
    >
      <Text className={`text-sm ${danger ? 'text-red-600' : 'text-gray-900'}`}>{label}</Text>
      <ChevronRight size={18} color={danger ? '#dc2626' : '#9ca3af'} />
    </Pressable>
  );
}

export default function PrivacyControlsScreen() {
  const navigation = useNavigation();
  const { audioRetention, updateSetting } = useSettingsStore();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pt-2 pb-4">
        {navigation.canGoBack() && (
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={8}
            className="mr-3"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <ArrowLeft size={24} color="#111827" />
          </Pressable>
        )}
        <Text className="text-2xl font-semibold text-gray-900">Privacy Controls</Text>
      </View>

      <ScrollView className="flex-1">
        <SectionHeader title="AUDIO RETENTION" />
        <View className="px-4">
          {RETENTION_OPTIONS.map((opt) => {
            const active = audioRetention === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => updateSetting('audioRetention', opt.key)}
                className="flex-row items-center py-3 gap-3"
              >
                {active ? (
                  <CircleDot size={20} color="#475569" />
                ) : (
                  <Circle size={20} color="#d1d5db" />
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

        <View className="h-4" />
        <SectionHeader title="DATA MANAGEMENT" />
        <DeleteRow label="Delete last hour" onPress={() => {}} />
        <DeleteRow label="Delete today's data" onPress={() => {}} />
        <DeleteRow label="Delete all data" onPress={() => {}} danger />

        <View className="h-4" />
        <SectionHeader title="CLOUD DATA" />
        <View className="mx-4 rounded-xl bg-gray-50 p-4">
          <View className="flex-row items-start gap-3">
            <Shield size={20} color="#475569" className="mt-0.5" />
            <View className="flex-1">
              <Text className="text-sm font-medium text-gray-900 mb-1">
                End-to-end encryption
              </Text>
              <Text className="text-sm text-gray-600 leading-relaxed">
                All data synced to the cloud is encrypted with your personal key. Audio
                is processed on-device and never uploaded. Only transcriptions and
                extracted metadata are synced when cloud sync is enabled.
              </Text>
            </View>
          </View>
        </View>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
