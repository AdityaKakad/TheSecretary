import React from 'react';
import { View, Text, Pressable } from 'react-native';

interface SectionHeaderProps {
  title: string;
  rightText?: string;
  onRightPress?: () => void;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, rightText, onRightPress }) => {
  return (
    <View className="flex-row items-center justify-between px-4 py-2">
      <Text className="text-xs uppercase tracking-wider text-gray-400 font-medium">
        {title}
      </Text>
      {rightText && onRightPress && (
        <Pressable onPress={onRightPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <Text className="text-sm text-slate-600">{rightText}</Text>
        </Pressable>
      )}
    </View>
  );
};

export default SectionHeader;
