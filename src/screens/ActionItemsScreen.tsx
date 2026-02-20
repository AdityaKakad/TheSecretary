import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CheckSquare } from 'lucide-react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useConversationStore } from '../store/conversationStore';
import type { ActionItem } from '../types';
import SectionHeader from '../components/SectionHeader';
import ActionItemRow from '../components/ActionItemRow';
import EmptyState from '../components/EmptyState';

type FilterType = 'all' | 'pending' | 'completed';

type RouteParams = {
  ActionItems: { filter?: 'overdue' | 'pending' | 'completed' };
};

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
];

function classifyItem(item: ActionItem): 'overdue' | 'due_this_week' | 'no_due_date' {
  if (!item.dueDate) return 'no_due_date';
  const now = new Date();
  const due = new Date(item.dueDate);
  if (due < now && item.status === 'pending') return 'overdue';
  const weekFromNow = new Date();
  weekFromNow.setDate(weekFromNow.getDate() + 7);
  if (due <= weekFromNow) return 'due_this_week';
  return 'due_this_week';
}

const GROUP_ORDER = ['overdue', 'due_this_week', 'no_due_date'] as const;
const GROUP_LABELS: Record<string, string> = {
  overdue: 'OVERDUE',
  due_this_week: 'DUE THIS WEEK',
  no_due_date: 'NO DUE DATE',
};

export default function ActionItemsScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'ActionItems'>>();
  const initialFilter = route.params?.filter === 'completed' ? 'completed' : route.params?.filter === 'overdue' ? 'pending' : 'all';
  const [activeFilter, setActiveFilter] = useState<FilterType>(initialFilter);

  const { actionItems, completeActionItem } = useConversationStore();

  const filtered = useMemo(() => {
    if (activeFilter === 'pending') return actionItems.filter((i) => i.status === 'pending');
    if (activeFilter === 'completed') return actionItems.filter((i) => i.status === 'done');
    return actionItems;
  }, [actionItems, activeFilter]);

  const grouped = useMemo(() => {
    const groups: Record<string, ActionItem[]> = {};
    for (const item of filtered) {
      const key = item.status === 'done' ? 'no_due_date' : classifyItem(item);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return groups;
  }, [filtered]);

  const canGoBack = navigation.canGoBack();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pt-2 pb-4">
        {canGoBack && (
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={8}
            className="mr-3"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <ArrowLeft size={24} color="#111827" />
          </Pressable>
        )}
        <Text className="text-2xl font-semibold text-gray-900">Action Items</Text>
      </View>

      <View className="flex-row px-4 gap-2 mb-4">
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setActiveFilter(f.key)}
            className={`px-4 py-2 rounded-full ${
              activeFilter === f.key ? 'bg-slate-600' : 'bg-gray-100'
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                activeFilter === f.key ? 'text-white' : 'text-gray-600'
              }`}
            >
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView className="flex-1">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<CheckSquare size={40} color="#d1d5db" />}
            title="No action items"
            description="Action items extracted from your conversations will appear here."
          />
        ) : (
          GROUP_ORDER.map((groupKey) => {
            const items = grouped[groupKey];
            if (!items || items.length === 0) return null;
            return (
              <View key={groupKey} className="mb-4">
                <SectionHeader title={GROUP_LABELS[groupKey]} />
                {items.map((item) => (
                  <ActionItemRow
                    key={item.id}
                    item={item}
                    onToggle={() => {
                      if (item.status === 'pending') completeActionItem(item.id);
                    }}
                    onPress={() => {}}
                  />
                ))}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
