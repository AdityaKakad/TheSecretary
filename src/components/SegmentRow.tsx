import React from 'react';
import { View, Text } from 'react-native';
import type { Segment } from '../types';
import { formatTime } from '../utils/dateUtils';

const BORDER_PALETTE = [
  '#64748b', // slate-500
  '#6b7280', // gray-500
  '#78716c', // stone-500
  '#94a3b8', // slate-400
  '#9ca3af', // gray-400
  '#a8a29e', // stone-400
  '#475569', // slate-600
  '#4b5563', // gray-600
];

function hashToIndex(speakerId: string, paletteLength: number): number {
  let hash = 0;
  for (let i = 0; i < speakerId.length; i++) {
    hash = (hash * 31 + speakerId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % paletteLength;
}

interface SegmentRowProps {
  segment: Segment;
}

const SegmentRow: React.FC<SegmentRowProps> = ({ segment }) => {
  const borderColor = BORDER_PALETTE[hashToIndex(segment.speakerId, BORDER_PALETTE.length)];

  return (
    <View
      className="py-2 px-4 ml-2"
      style={{ borderLeftWidth: 3, borderLeftColor: borderColor }}
    >
      <View className="flex-row items-center gap-2 mb-1">
        <Text className="font-semibold text-gray-900 text-sm">
          {segment.speakerName || `Speaker ${segment.speakerId}`}
        </Text>
        <Text className="text-xs text-gray-400">
          {formatTime(segment.startTime)}
        </Text>
      </View>
      <Text className="text-sm text-gray-900 leading-5">{segment.text}</Text>
    </View>
  );
};

export default SegmentRow;
