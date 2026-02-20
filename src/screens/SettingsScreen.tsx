import React from 'react';
import { View, Text, Pressable, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, LogOut, Trash2 } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useSettingsStore } from '../store/settingsStore';
import SectionHeader from '../components/SectionHeader';

const TONE_OPTIONS: { key: 'professional' | 'casual' | 'brief'; label: string }[] = [
  { key: 'professional', label: 'Professional' },
  { key: 'casual', label: 'Casual' },
  { key: 'brief', label: 'Brief' },
];

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3">
      <Text className="text-sm text-gray-900">{label}</Text>
      <Text className="text-sm text-gray-500">{value}</Text>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3">
      <Text className="text-sm text-gray-900">{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#d1d5db', true: '#475569' }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

function NavRow({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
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

export default function SettingsScreen() {
  const navigation = useNavigation<any>();
  const settings = useSettingsStore();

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
        <Text className="text-2xl font-semibold text-gray-900">Settings</Text>
      </View>

      <ScrollView className="flex-1">
        <SectionHeader title="RECORDING" />
        <ToggleRow
          label="Auto-start recording"
          value={settings.recordingAutoStart}
          onToggle={(v) => settings.updateSetting('recordingAutoStart', v)}
        />
        <SettingRow label="Start time" value={settings.recordingStartTime} />
        <SettingRow label="Stop time" value={settings.recordingStopTime} />

        <View className="h-4" />
        <SectionHeader title="BRIEFINGS" />
        <SettingRow label="Evening briefing" value={settings.eveningBriefingTime} />
        <SettingRow label="Morning briefing" value={settings.morningBriefingTime} />
        <View className="px-4 py-3">
          <Text className="text-sm text-gray-900 mb-2">Tone</Text>
          <View className="flex-row gap-2">
            {TONE_OPTIONS.map((opt) => {
              const active = settings.briefingTone === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => settings.updateSetting('briefingTone', opt.key)}
                  className={`flex-1 items-center py-2 rounded-lg border ${
                    active ? 'bg-slate-600 border-slate-600' : 'bg-white border-gray-200'
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${active ? 'text-white' : 'text-gray-600'}`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="h-4" />
        <SectionHeader title="CLOUD AND SYNC" />
        <ToggleRow
          label="Cloud sync"
          value={settings.cloudSyncEnabled}
          onToggle={(v) => settings.updateSetting('cloudSyncEnabled', v)}
        />
        <View className="px-4 py-1">
          <Text className="text-xs text-gray-400">Last synced: Never</Text>
        </View>

        <View className="h-4" />
        <SectionHeader title="PRIVACY AND DATA" />
        <NavRow
          label="Privacy controls"
          onPress={() => navigation.navigate('PrivacyControls')}
        />
        <NavRow label="Export data" onPress={() => {}} />
        <NavRow label="Voice enrollment" onPress={() => {}} />

        <View className="h-4" />
        <SectionHeader title="ACCOUNT" />
        <SettingRow label="Email" value="user@example.com" />
        <SettingRow label="Subscription" value="Free" />
        <Pressable
          onPress={() => {}}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          className="flex-row items-center px-4 py-3 gap-2"
        >
          <LogOut size={18} color="#475569" />
          <Text className="text-sm text-gray-900">Sign out</Text>
        </Pressable>
        <Pressable
          onPress={() => {}}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          className="flex-row items-center px-4 py-3 gap-2"
        >
          <Trash2 size={18} color="#dc2626" />
          <Text className="text-sm text-red-600">Delete account</Text>
        </Pressable>

        <View className="py-8">
          <Text className="text-gray-400 text-center text-xs">TheSecretary v1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
