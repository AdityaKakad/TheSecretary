import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Person } from '../types';
import { formatRelative } from '../utils/dateUtils';
import PersonAvatar from './PersonAvatar';

interface PersonRowProps {
  person: Person;
  onPress: () => void;
}

const PersonRow: React.FC<PersonRowProps> = ({ person, onPress }) => {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      className="flex-row items-center py-3 px-4 gap-3"
    >
      <PersonAvatar name={person.name} size={40} />

      <View className="flex-1">
        <Text className="text-sm font-semibold text-gray-900">
          {person.name || 'Unknown'}
        </Text>
        {person.inferredRole && (
          <Text className="text-xs text-gray-500">{person.inferredRole}</Text>
        )}
      </View>

      <View className="items-end">
        <Text className="text-xs text-gray-500">
          {person.interactionCount} conversation{person.interactionCount !== 1 ? 's' : ''}
        </Text>
        <Text className="text-xs text-gray-400">
          {formatRelative(person.lastSeenAt)}
        </Text>
      </View>
    </Pressable>
  );
};

export default PersonRow;
