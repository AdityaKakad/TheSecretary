import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, MessageSquare, Users, CheckSquare, Clock } from 'lucide-react-native';

import type { TodayStackParamList } from '../navigation/MainNavigator';
import { useConversationStore } from '../store/conversationStore';
import { useRecordingStore } from '../store/recordingStore';
import { getConversationPeople } from '../services/mockData';
import { getGreeting, formatDate, formatDuration } from '../utils/dateUtils';
import RecordingIndicator from '../components/RecordingIndicator';
import SectionHeader from '../components/SectionHeader';
import ConversationCard from '../components/ConversationCard';
import ActionItemRow from '../components/ActionItemRow';

type Navigation = NativeStackNavigationProp<TodayStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<Navigation>();
  const { conversations, actionItems, briefing } = useConversationStore();
  const { recordingState } = useRecordingStore();

  const pendingActions = actionItems.filter(a => a.status === 'pending');
  const recentConversations = [...conversations]
    .sort((a, b) => b.startTime - a.startTime)
    .slice(0, 3);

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
        <View className="flex-row items-center justify-between px-4 pt-2 pb-4">
          <Text className="text-2xl font-semibold text-gray-900">
            TheSecretary
          </Text>
          <RecordingIndicator state={recordingState} onPress={() => {}} />
        </View>

        <View className="px-4 pb-4">
          <Text className="text-lg text-gray-600">
            {getGreeting()}, User
          </Text>
          <Text className="text-sm text-gray-400">{formatDate(Date.now())}</Text>
        </View>

        {briefing && (
          <Pressable
            className="mx-4 mb-4 rounded-xl border border-gray-200 bg-white p-4"
            onPress={() => navigation.navigate('Briefing')}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Text className="text-base font-semibold text-gray-900 mb-1">
              {briefing.headline}
            </Text>
            <Text className="text-sm text-gray-500 mb-3" numberOfLines={2}>
              {briefing.summary}
            </Text>

            <View className="flex-row flex-wrap">
              <View className="w-1/2 py-2">
                <View className="flex-row items-center gap-2">
                  <MessageSquare size={14} color="#9ca3af" />
                  <Text className="text-sm text-gray-500">
                    {briefing.stats.conversations} conversations
                  </Text>
                </View>
              </View>
              <View className="w-1/2 py-2">
                <View className="flex-row items-center gap-2">
                  <Users size={14} color="#9ca3af" />
                  <Text className="text-sm text-gray-500">
                    {briefing.stats.people} people
                  </Text>
                </View>
              </View>
              <View className="w-1/2 py-2">
                <View className="flex-row items-center gap-2">
                  <CheckSquare size={14} color="#9ca3af" />
                  <Text className="text-sm text-gray-500">
                    {briefing.stats.actionItems} action items
                  </Text>
                </View>
              </View>
              <View className="w-1/2 py-2">
                <View className="flex-row items-center gap-2">
                  <Clock size={14} color="#9ca3af" />
                  <Text className="text-sm text-gray-500">
                    {briefing.stats.totalMinutes} min
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row items-center mt-2">
              <Text className="text-sm text-slate-600">View Full Briefing</Text>
              <ChevronRight size={16} color="#475569" />
            </View>
          </Pressable>
        )}

        <SectionHeader
          title="Action Items"
          rightText="See all"
          onRightPress={() => navigation.navigate('ActionItems')}
        />

        <View>
          {pendingActions.slice(0, 3).map(item => (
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

        <SectionHeader title="Recent Conversations" />

        <View className="px-4 gap-3 pb-6">
          {recentConversations.map(conv => {
            const people = getConversationPeople(conv.id);
            const speakerNames = people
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
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
