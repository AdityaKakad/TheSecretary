import React, { useMemo } from 'react';
import { View, Text, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search } from 'lucide-react-native';

import type { ConversationsStackParamList } from '../navigation/MainNavigator';
import type { Conversation } from '../types';
import { useConversationStore } from '../store/conversationStore';
import { getConversationPeople } from '../services/mockData';
import { formatDateLabel } from '../utils/dateUtils';
import ConversationCard from '../components/ConversationCard';

type Navigation = NativeStackNavigationProp<
  ConversationsStackParamList,
  'Conversations'
>;

type ListItem =
  | { type: 'header'; label: string; key: string }
  | { type: 'conversation'; conversation: Conversation; key: string };

export default function ConversationsScreen() {
  const navigation = useNavigation<Navigation>();
  const { conversations, actionItems } = useConversationStore();

  const listData = useMemo(() => {
    const sorted = [...conversations].sort(
      (a, b) => b.startTime - a.startTime,
    );
    const items: ListItem[] = [];
    let lastLabel = '';

    for (const conv of sorted) {
      const label = formatDateLabel(conv.startTime);
      if (label !== lastLabel) {
        items.push({ type: 'header', label, key: `header_${label}` });
        lastLabel = label;
      }
      items.push({ type: 'conversation', conversation: conv, key: conv.id });
    }

    return items;
  }, [conversations]);

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'header') {
      return (
        <View className="px-4 pt-4 pb-2">
          <Text className="text-xs uppercase tracking-wider text-gray-400 font-medium">
            {item.label}
          </Text>
        </View>
      );
    }

    const conv = item.conversation;
    const people = getConversationPeople(conv.id);
    const speakerNames = people
      .filter(p => p.id !== 'p_self')
      .map(p => p.name || 'Unknown');
    const actionCount = actionItems.filter(
      a => a.conversationId === conv.id,
    ).length;

    return (
      <View className="px-4 pb-3">
        <ConversationCard
          conversation={conv}
          speakerNames={speakerNames}
          actionItemCount={actionCount}
          onPress={() =>
            navigation.navigate('ConversationDetail', {
              conversationId: conv.id,
            })
          }
        />
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-4 pt-2 pb-4">
        <Text className="text-2xl font-semibold text-gray-900">
          Conversations
        </Text>
      </View>

      <View className="px-4 pb-3">
        <View className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2 gap-2">
          <Search size={16} color="#9ca3af" />
          <TextInput
            className="flex-1 text-sm text-gray-900"
            placeholder="Search conversations..."
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={item => item.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </SafeAreaView>
  );
}
