import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';

import { useConversationStore } from '../store/conversationStore';
import {
  getPersonConversations,
  getConversationPeople,
} from '../services/mockData';
import { formatDate } from '../utils/dateUtils';
import PersonAvatar from '../components/PersonAvatar';
import SectionHeader from '../components/SectionHeader';
import ActionItemRow from '../components/ActionItemRow';
import ConversationCard from '../components/ConversationCard';

type ParamList = {
  PersonDetail: { personId: string };
};

export default function PersonDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<ParamList, 'PersonDetail'>>();
  const { personId } = route.params;

  const { people, actionItems } = useConversationStore();
  const person = people.find(p => p.id === personId);

  if (!person) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-400">Person not found</Text>
      </SafeAreaView>
    );
  }

  const displayName = person.name || 'Unknown';
  const personConversations = getPersonConversations(personId);
  const openActions = actionItems.filter(
    a => a.status === 'pending' && a.assigneeName === person.name,
  );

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
          <Text
            className="text-lg font-semibold text-gray-900 flex-1"
            numberOfLines={1}
          >
            {displayName}
          </Text>
        </View>

        <View className="items-center px-4 pb-4">
          <PersonAvatar name={person.name} size={64} />
          <Text className="text-xl font-semibold text-gray-900 mt-3">
            {displayName}
          </Text>
          {person.inferredRole && (
            <Text className="text-sm text-gray-500 mt-1">
              {person.inferredRole}
            </Text>
          )}
          <Text className="text-sm text-gray-400 mt-1">
            {person.interactionCount} conversation
            {person.interactionCount !== 1 ? 's' : ''}
            {' \u00b7 '}since {formatDate(person.firstSeenAt)}
          </Text>
        </View>

        <View className="flex-row px-4 pb-4 gap-3">
          <Pressable
            className="flex-1 rounded-lg border border-gray-200 py-2 items-center"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text className="text-sm text-gray-700">Edit Name</Text>
          </Pressable>
          <Pressable
            className="flex-1 rounded-lg border border-gray-200 py-2 items-center"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text className="text-sm text-gray-700">Add Note</Text>
          </Pressable>
        </View>

        {openActions.length > 0 && (
          <>
            <SectionHeader title="Open Action Items" />
            <View className="pb-4">
              {openActions.map(item => (
                <ActionItemRow
                  key={item.id}
                  item={item}
                  onToggle={() => handleToggleAction(item.id)}
                  onPress={() => {
                    if (item.conversationId) {
                      navigation.navigate('ConversationDetail', {
                        conversationId: item.conversationId,
                      });
                    }
                  }}
                />
              ))}
            </View>
          </>
        )}

        <SectionHeader title="Conversation History" />
        <View className="px-4 gap-3 pb-4">
          {personConversations.length > 0 ? (
            personConversations.map(conv => {
              const convPeople = getConversationPeople(conv.id);
              const speakerNames = convPeople
                .filter(p => p.id !== 'p_self')
                .map(p => p.name || 'Unknown');
              const actionCount = actionItems.filter(
                a => a.conversationId === conv.id,
              ).length;

              return (
                <ConversationCard
                  key={conv.id}
                  conversation={conv}
                  speakerNames={speakerNames}
                  actionItemCount={actionCount}
                  onPress={() =>
                    navigation.navigate('ConversationDetail', {
                      conversationId: conv.id,
                    })
                  }
                />
              );
            })
          ) : (
            <Text className="text-sm text-gray-400 py-2">
              No conversations yet
            </Text>
          )}
        </View>

        <SectionHeader title="Notes" />
        <View className="px-4 pb-6">
          <Text className="text-sm text-gray-500">
            {person.notes || 'No notes yet'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
