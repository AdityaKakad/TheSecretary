import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { Pause, Play, Square, Trash2 } from 'lucide-react-native';
import { useRecordingStore } from '../store/recordingStore';
import { formatDurationLong } from '../utils/dateUtils';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function RecordingSheet({ visible, onClose }: Props) {
  const { recordingState, sessionStartedAt, conversationsCapturedToday, pause, resume, stopSession } =
    useRecordingStore();

  const isActive = recordingState === 'RECORDING' || recordingState === 'BUFFERING';
  const isPaused = recordingState === 'PAUSED';
  const elapsed = sessionStartedAt ? Math.floor((Date.now() - sessionStartedAt) / 1000) : 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/30" onPress={onClose}>
        <View className="flex-1" />
        <Pressable className="bg-white rounded-t-2xl px-6 pb-8 pt-3" onPress={e => e.stopPropagation()}>
          <View className="w-10 h-1 bg-gray-300 rounded-full self-center mb-6" />

          <Text className="text-lg font-semibold text-gray-900">
            {isActive ? 'Recording Active' : isPaused ? 'Recording Paused' : 'Not Recording'}
          </Text>

          {sessionStartedAt && (
            <Text className="text-sm text-gray-500 mt-1">
              Started {formatDurationLong(elapsed)} ago
            </Text>
          )}

          <Text className="text-sm text-gray-500 mt-1">
            Today: {conversationsCapturedToday} conversation{conversationsCapturedToday !== 1 ? 's' : ''} captured
          </Text>

          <View className="flex-row gap-3 mt-6">
            {isActive && (
              <Pressable
                className="flex-1 flex-row items-center justify-center gap-2 h-12 rounded-xl bg-gray-100"
                onPress={pause}
              >
                <Pause size={18} color="#475569" />
                <Text className="text-sm font-medium text-slate-600">Pause</Text>
              </Pressable>
            )}

            {isPaused && (
              <Pressable
                className="flex-1 flex-row items-center justify-center gap-2 h-12 rounded-xl bg-slate-600"
                onPress={resume}
              >
                <Play size={18} color="#FFFFFF" />
                <Text className="text-sm font-medium text-white">Resume</Text>
              </Pressable>
            )}

            <Pressable
              className="flex-1 flex-row items-center justify-center gap-2 h-12 rounded-xl border border-gray-200"
              onPress={() => {
                stopSession();
                onClose();
              }}
            >
              <Square size={18} color="#475569" />
              <Text className="text-sm font-medium text-slate-600">Stop</Text>
            </Pressable>
          </View>

          <Pressable className="flex-row items-center justify-center gap-2 mt-4 py-3">
            <Trash2 size={14} color="#DC2626" />
            <Text className="text-sm text-red-600">Delete last 5 minutes</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
