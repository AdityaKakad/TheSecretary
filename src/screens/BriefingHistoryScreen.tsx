import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, FileText } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { mockBriefing } from '../services/mockData';
import { formatDate } from '../utils/dateUtils';
import EmptyState from '../components/EmptyState';

export default function BriefingHistoryScreen() {
  const navigation = useNavigation<any>();
  const briefings = mockBriefing ? [mockBriefing] : [];

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pt-2 pb-4">
        {navigation.canGoBack() && (
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={8}
            className="mr-3"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <ArrowLeft size={24} color="#111827" />
          </Pressable>
        )}
        <Text className="text-2xl font-semibold text-gray-900">Briefing History</Text>
      </View>

      <ScrollView className="flex-1">
        {briefings.length === 0 ? (
          <EmptyState
            icon={<FileText size={40} color="#d1d5db" />}
            title="No briefings yet"
            description="Your past briefings will be listed here."
          />
        ) : (
          briefings.map((b) => (
            <Pressable
              key={b.id}
              onPress={() =>
                navigation.navigate('Briefing', { date: b.date, type: b.type })
              }
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              className="flex-row items-center px-4 py-4 border-b border-gray-100"
            >
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">
                  {formatDate(new Date(b.date).getTime())}
                </Text>
                <Text className="text-sm text-gray-500 mt-0.5" numberOfLines={1}>
                  {b.headline}
                </Text>
                <View className="flex-row items-center gap-3 mt-1">
                  <Text className="text-xs text-gray-400">
                    {b.stats.conversations} conversations
                  </Text>
                  <Text className="text-xs text-gray-400">
                    {b.stats.actionItems} action items
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color="#9ca3af" />
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
