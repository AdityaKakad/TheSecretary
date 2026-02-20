import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Clock, Users, CheckSquare } from 'lucide-react-native';
import type { Conversation } from '../types';
import { formatTime, formatDuration } from '../utils/dateUtils';

interface ConversationCardProps {
  conversation: Conversation;
  speakerNames: string[];
  actionItemCount: number;
  onPress: () => void;
}

const ConversationCard: React.FC<ConversationCardProps> = ({
  conversation,
  speakerNames,
  actionItemCount,
  onPress,
}) => {
  const title = conversation.summary || conversation.topics[0] || 'Untitled Conversation';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      className="rounded-xl border border-gray-200 bg-white p-4"
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-xs text-gray-400">
          {formatTime(conversation.startTime)}
        </Text>
        <View className="flex-row items-center gap-1">
          <Clock size={12} color="#9ca3af" />
          <Text className="text-xs text-gray-400">
            {formatDuration(conversation.durationSeconds)}
          </Text>
        </View>
      </View>

      <Text className="text-base font-semibold text-gray-900 mb-1" numberOfLines={2}>
        {title}
      </Text>

      <View className="flex-row items-center mt-2 gap-3">
        {speakerNames.length > 0 && (
          <View className="flex-row items-center gap-1 flex-shrink">
            <Users size={13} color="#9ca3af" />
            <Text className="text-xs text-gray-500" numberOfLines={1}>
              {speakerNames.join(', ')}
            </Text>
          </View>
        )}

        {actionItemCount > 0 && (
          <View className="flex-row items-center gap-1">
            <CheckSquare size={13} color="#475569" />
            <Text className="text-xs font-medium text-slate-600">
              {actionItemCount}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

export default ConversationCard;
