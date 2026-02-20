import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Users,
  CheckSquare,
  Clock,
  FileText,
} from 'lucide-react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useConversationStore } from '../store/conversationStore';
import type { Briefing, FollowUp } from '../types';
import { formatDate } from '../utils/dateUtils';
import SectionHeader from '../components/SectionHeader';
import ActionItemRow from '../components/ActionItemRow';
import EmptyState from '../components/EmptyState';

type RouteParams = {
  Briefing: { date?: string; type?: 'evening' | 'morning' };
};

interface CollapsibleSectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function CollapsibleSection({ title, children, defaultOpen = true }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View className="mb-4">
      <Pressable
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center justify-between px-4 py-2"
      >
        <Text className="text-xs uppercase tracking-wider text-gray-400 font-medium">
          {title}
        </Text>
        {open ? (
          <ChevronUp size={16} color="#9ca3af" />
        ) : (
          <ChevronDown size={16} color="#9ca3af" />
        )}
      </Pressable>
      {open && children}
    </View>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View className="flex-1 rounded-xl bg-gray-50 p-3 items-center gap-1">
      {icon}
      <Text className="text-lg font-semibold text-gray-900">{value}</Text>
      <Text className="text-xs text-gray-500">{label}</Text>
    </View>
  );
}

function FollowUpCard({ followUp }: { followUp: FollowUp }) {
  return (
    <View className="rounded-xl border border-gray-200 p-4 mx-4 mb-2">
      <Text className="text-sm text-gray-700 mb-1">{followUp.description}</Text>
      <Text className="text-xs text-gray-500">{followUp.personName}</Text>
    </View>
  );
}

export default function BriefingScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'Briefing'>>();
  const briefingType = route.params?.type ?? 'evening';

  const { briefing, completeActionItem } = useConversationStore();

  if (!briefing) {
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
          <Text className="text-2xl font-semibold text-gray-900">Briefing</Text>
        </View>
        <EmptyState
          icon={<FileText size={40} color="#d1d5db" />}
          title="No briefing available"
          description="Your daily briefing will appear here once generated."
        />
      </SafeAreaView>
    );
  }

  const title = briefingType === 'morning' ? 'Morning Briefing' : 'Evening Briefing';
  const dateLabel = formatDate(new Date(briefing.date).getTime());

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pt-2 pb-1">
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
        <View>
          <Text className="text-2xl font-semibold text-gray-900">{title}</Text>
          <Text className="text-sm text-gray-500">{dateLabel}</Text>
        </View>
      </View>

      <ScrollView className="flex-1 pt-4">
        <CollapsibleSection title="SUMMARY">
          <Text className="text-base text-gray-700 leading-relaxed px-4">
            {briefing.summary}
          </Text>
        </CollapsibleSection>

        <CollapsibleSection title="STATS">
          <View className="px-4 gap-2">
            <View className="flex-row gap-2">
              <StatCard
                icon={<MessageSquare size={18} color="#475569" />}
                label="Conversations"
                value={String(briefing.stats.conversations)}
              />
              <StatCard
                icon={<Users size={18} color="#475569" />}
                label="People"
                value={String(briefing.stats.people)}
              />
            </View>
            <View className="flex-row gap-2">
              <StatCard
                icon={<CheckSquare size={18} color="#475569" />}
                label="Action Items"
                value={String(briefing.stats.actionItems)}
              />
              <StatCard
                icon={<Clock size={18} color="#475569" />}
                label="Total Time"
                value={`${briefing.stats.totalMinutes}m`}
              />
            </View>
          </View>
        </CollapsibleSection>

        <CollapsibleSection title="ACTION ITEMS">
          {briefing.topActions.length === 0 ? (
            <Text className="text-sm text-gray-500 px-4">No action items.</Text>
          ) : (
            briefing.topActions.map((item) => (
              <ActionItemRow
                key={item.id}
                item={item}
                onToggle={() => {
                  if (item.status === 'pending') completeActionItem(item.id);
                }}
                onPress={() => {}}
              />
            ))
          )}
        </CollapsibleSection>

        <CollapsibleSection title="FOLLOW-UPS YOU OWE">
          {briefing.followUps.length === 0 ? (
            <Text className="text-sm text-gray-500 px-4">No follow-ups.</Text>
          ) : (
            briefing.followUps.map((fu, idx) => (
              <FollowUpCard key={idx} followUp={fu} />
            ))
          )}
        </CollapsibleSection>

        <CollapsibleSection title="PATTERNS">
          {briefing.patterns.length === 0 ? (
            <Text className="text-sm text-gray-500 px-4">No patterns detected.</Text>
          ) : (
            <View className="px-4 gap-2">
              {briefing.patterns.map((p, idx) => (
                <View key={idx} className="flex-row items-start gap-2">
                  <Text className="text-sm text-gray-400 mt-0.5">-</Text>
                  <Text className="text-sm text-gray-700 flex-1">{p}</Text>
                </View>
              ))}
            </View>
          )}
        </CollapsibleSection>

        {briefingType === 'evening' && briefing.morningPreview && (
          <CollapsibleSection title="TOMORROW PREVIEW">
            <Text className="text-base text-gray-700 leading-relaxed px-4">
              {briefing.morningPreview}
            </Text>
          </CollapsibleSection>
        )}

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
