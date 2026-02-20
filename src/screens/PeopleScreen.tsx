import React, { useMemo } from 'react';
import { View, Text, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search } from 'lucide-react-native';

import type { PeopleStackParamList } from '../navigation/MainNavigator';
import type { Person } from '../types';
import { useConversationStore } from '../store/conversationStore';
import PersonRow from '../components/PersonRow';
import SectionHeader from '../components/SectionHeader';

type Navigation = NativeStackNavigationProp<PeopleStackParamList, 'People'>;

type ListItem =
  | { type: 'header'; title: string; key: string }
  | { type: 'person'; person: Person; key: string };

export default function PeopleScreen() {
  const navigation = useNavigation<Navigation>();
  const { people } = useConversationStore();

  const activePeople = useMemo(
    () => people.filter(p => p.id !== 'p_self' && p.status === 'active'),
    [people],
  );

  const recentPeople = useMemo(
    () =>
      [...activePeople]
        .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
        .slice(0, 5),
    [activePeople],
  );

  const allPeople = useMemo(
    () =>
      [...activePeople].sort((a, b) =>
        (a.name || '').localeCompare(b.name || ''),
      ),
    [activePeople],
  );

  const listData = useMemo(() => {
    const items: ListItem[] = [];

    items.push({ type: 'header', title: 'Recent', key: 'header_recent' });
    for (const p of recentPeople) {
      items.push({ type: 'person', person: p, key: `recent_${p.id}` });
    }

    items.push({ type: 'header', title: 'All', key: 'header_all' });
    for (const p of allPeople) {
      items.push({ type: 'person', person: p, key: `all_${p.id}` });
    }

    return items;
  }, [recentPeople, allPeople]);

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'header') {
      return <SectionHeader title={item.title} />;
    }

    return (
      <PersonRow
        person={item.person}
        onPress={() =>
          navigation.navigate('PersonDetail', { personId: item.person.id })
        }
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-4 pt-2 pb-4">
        <Text className="text-2xl font-semibold text-gray-900">People</Text>
      </View>

      <View className="px-4 pb-3">
        <View className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2 gap-2">
          <Search size={16} color="#9ca3af" />
          <TextInput
            className="flex-1 text-sm text-gray-900"
            placeholder="Search people..."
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
