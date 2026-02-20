import React from 'react';
import { View, Text } from 'react-native';

interface PersonAvatarProps {
  name: string | null;
  size?: number;
}

const PersonAvatar: React.FC<PersonAvatarProps> = ({ name, size = 40 }) => {
  const letter = name ? name.charAt(0).toUpperCase() : '?';
  const fontSize = size * 0.42;

  return (
    <View
      className="bg-gray-100 items-center justify-center"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text
        className="text-slate-600 font-semibold"
        style={{ fontSize, lineHeight: fontSize * 1.2 }}
      >
        {letter}
      </Text>
    </View>
  );
};

export default PersonAvatar;
