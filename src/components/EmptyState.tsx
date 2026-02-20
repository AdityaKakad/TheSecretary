import React from 'react';
import { View, Text } from 'react-native';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description }) => {
  return (
    <View className="items-center px-6" style={{ paddingTop: 48 }}>
      <View className="mb-4 text-gray-300">{icon}</View>
      <Text className="text-lg font-semibold text-gray-900 mb-2">{title}</Text>
      <Text className="text-sm text-gray-500 text-center">{description}</Text>
    </View>
  );
};

export default EmptyState;
