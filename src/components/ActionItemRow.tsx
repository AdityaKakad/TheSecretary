import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Circle, CheckCircle2 } from 'lucide-react-native';
import type { ActionItem } from '../types';

interface ActionItemRowProps {
  item: ActionItem;
  onToggle: () => void;
  onPress: () => void;
}

function getDueDateStyle(dueDate: string): { label: string; colorClass: string } {
  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: 'Overdue', colorClass: 'text-red-600' };
  }
  if (diffDays <= 2) {
    return { label: diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `In ${diffDays}d`, colorClass: 'text-amber-600' };
  }
  return { label: `In ${diffDays}d`, colorClass: 'text-gray-500' };
}

const ActionItemRow: React.FC<ActionItemRowProps> = ({ item, onToggle, onPress }) => {
  const isDone = item.status === 'done';
  const dueDateInfo = item.dueDate ? getDueDateStyle(item.dueDate) : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      className="flex-row items-start py-3 px-4 gap-3"
    >
      <Pressable onPress={onToggle} hitSlop={8} className="mt-0.5">
        {isDone ? (
          <CheckCircle2 size={20} color="#475569" />
        ) : (
          <Circle size={20} color="#d1d5db" />
        )}
      </Pressable>

      <View className="flex-1">
        <Text
          className={`text-sm ${isDone ? 'line-through text-gray-400' : 'text-gray-900'}`}
          numberOfLines={2}
        >
          {item.task}
        </Text>

        <View className="flex-row items-center mt-1 gap-2">
          {dueDateInfo && (
            <Text className={`text-xs ${dueDateInfo.colorClass}`}>
              {dueDateInfo.label}
            </Text>
          )}
          {item.conversationId && (
            <Text className="text-xs text-gray-400">
              From conversation
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
};

export default ActionItemRow;
