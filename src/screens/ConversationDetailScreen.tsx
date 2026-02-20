import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { ChevronLeft, Clock, Users, CheckSquare } from 'lucide-react-native';

import { useConversationStore } from '../store/conversationStore';
import { getConversationPeople } from '../services/mockData';
import { formatDate, formatDuration } from '../utils/dateUtils';
import SegmentRow from '../components/SegmentRow';
import ActionItemRow from '../components/ActionItemRow';
import PersonRow from '../components/PersonRow';
import SectionHeader from '../components/SectionHeader';

type ParamList = {
  ConversationDetail: { conversationId: string };
};

export default function ConversationDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<ParamList, 'ConversationDetail'>>();
  const { conversationId } = route.params;

  const { conversations, segments, actionItems } = useConversationStore();
  const conversation = conversations.find(c => c.id === conversationId);

  if (!conversation) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-400">Conversation not found</Text>
      </SafeAreaView>
    );
  }

  const conversationSegments = segments[conversationId] || [];
  const conversationActions = actionItems.filter(
    a => a.conversationId === conversationId,
  );
  const people = getConversationPeople(conversationId);
  const title =
    conversation.summary || conversation.topics[0] || 'Untitled Conversation';

  const handleToggleAction = (id: string) => {
    const store = useConversationStore.getState();
    const item = store.actionItems.find(a => a.id === id);
    if (item?.status === 'done') {
      store.updateActionItem(id, { status: 'pending', completedAt: null });
    } else {
      store.completeActionItem(id);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1">
        <View className="flex-row items-center px-4 pt-2 pb-3 gap-3">
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <ChevronLeft size={24} color="#1f2937" />
          </Pressable>
          <View className="flex-1">
            <Text
              className="text-lg font-semibold text-gray-900"
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text className="text-xs text-gray-400">
              {formatDate(conversation.startTime)}
            </Text>
          </View>
        </View>

        <View className="flex-row px-4 pb-4 gap-4">
          <View className="flex-row items-center gap-1">
            <Clock size={14} color="#9ca3af" />
            <Text className="text-sm text-gray-500">
              {formatDuration(conversation.durationSeconds)}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Users size={14} color="#9ca3af" />
            <Text className="text-sm text-gray-500">
              {conversation.speakerCount} speakers
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <CheckSquare size={14} color="#9ca3af" />
            <Text className="text-sm text-gray-500">
              {conversationActions.length} items
            </Text>
          </View>
        </View>

        {conversation.topics.length > 0 && (
          <View className="flex-row flex-wrap px-4 pb-4 gap-2">
            {conversation.topics.map(topic => (
              <View key={topic} className="rounded-md bg-gray-100 px-2 py-1">
                <Text className="text-xs text-gray-600">{topic}</Text>
              </View>
            ))}
          </View>
        )}

        {conversationSegments.length > 0 && (
          <>
            <SectionHeader title="Transcript" />
            <View className="gap-1 pb-4">
              {conversationSegments.map(segment => (
                <SegmentRow key={segment.id} segment={segment} />
              ))}
            </View>
          </>
        )}

        {conversationActions.length > 0 && (
          <>
            <SectionHeader title="Action Items" />
            <View className="pb-4">
              {conversationActions.map(item => (
                <ActionItemRow
                  key={item.id}
                  item={item}
                  onToggle={() => handleToggleAction(item.id)}
                  onPress={() => {}}
                />
              ))}
            </View>
          </>
        )}

        {people.length > 0 && (
          <>
            <SectionHeader title="People" />
            <View className="pb-6">
              {people
                .filter(p => p.id !== 'p_self')
                .map(person => (
                  <PersonRow
                    key={person.id}
                    person={person}
                    onPress={() =>
                      navigation.navigate('PersonDetail', {
                        personId: person.id,
                      })
                    }
                  />
                ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
