import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home, MessageSquare, Users, Settings } from 'lucide-react-native';

import HomeScreen from '../screens/HomeScreen';
import ConversationsScreen from '../screens/ConversationsScreen';
import ConversationDetailScreen from '../screens/ConversationDetailScreen';
import PeopleScreen from '../screens/PeopleScreen';
import PersonDetailScreen from '../screens/PersonDetailScreen';
import BriefingScreen from '../screens/BriefingScreen';
import BriefingHistoryScreen from '../screens/BriefingHistoryScreen';
import ActionItemsScreen from '../screens/ActionItemsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PrivacyControlsScreen from '../screens/PrivacyControlsScreen';
import OnboardingScreen from '../screens/OnboardingScreen';

export type TodayStackParamList = {
  Home: undefined;
  Briefing: undefined;
  BriefingHistory: undefined;
  ConversationDetail: { conversationId: string };
  ActionItems: undefined;
  PersonDetail: { personId: string };
};

export type ConversationsStackParamList = {
  Conversations: undefined;
  ConversationDetail: { conversationId: string };
  PersonDetail: { personId: string };
};

export type PeopleStackParamList = {
  People: undefined;
  PersonDetail: { personId: string };
  ConversationDetail: { conversationId: string };
};

export type SettingsStackParamList = {
  Settings: undefined;
  PrivacyControls: undefined;
  Onboarding: undefined;
};

const TodayStackNav = createNativeStackNavigator<TodayStackParamList>();
const ConversationsStackNav = createNativeStackNavigator<ConversationsStackParamList>();
const PeopleStackNav = createNativeStackNavigator<PeopleStackParamList>();
const SettingsStackNav = createNativeStackNavigator<SettingsStackParamList>();
const Tab = createBottomTabNavigator();

const stackScreenOptions = {
  headerShown: false as const,
  animation: 'slide_from_right' as const,
};

function TodayStack() {
  return (
    <TodayStackNav.Navigator screenOptions={stackScreenOptions}>
      <TodayStackNav.Screen name="Home" component={HomeScreen} />
      <TodayStackNav.Screen name="Briefing" component={BriefingScreen} />
      <TodayStackNav.Screen name="BriefingHistory" component={BriefingHistoryScreen} />
      <TodayStackNav.Screen name="ConversationDetail" component={ConversationDetailScreen} />
      <TodayStackNav.Screen name="ActionItems" component={ActionItemsScreen} />
      <TodayStackNav.Screen name="PersonDetail" component={PersonDetailScreen} />
    </TodayStackNav.Navigator>
  );
}

function ConversationsStack() {
  return (
    <ConversationsStackNav.Navigator screenOptions={stackScreenOptions}>
      <ConversationsStackNav.Screen name="Conversations" component={ConversationsScreen} />
      <ConversationsStackNav.Screen name="ConversationDetail" component={ConversationDetailScreen} />
      <ConversationsStackNav.Screen name="PersonDetail" component={PersonDetailScreen} />
    </ConversationsStackNav.Navigator>
  );
}

function PeopleStack() {
  return (
    <PeopleStackNav.Navigator screenOptions={stackScreenOptions}>
      <PeopleStackNav.Screen name="People" component={PeopleScreen} />
      <PeopleStackNav.Screen name="PersonDetail" component={PersonDetailScreen} />
      <PeopleStackNav.Screen name="ConversationDetail" component={ConversationDetailScreen} />
    </PeopleStackNav.Navigator>
  );
}

function SettingsStack() {
  return (
    <SettingsStackNav.Navigator screenOptions={stackScreenOptions}>
      <SettingsStackNav.Screen name="Settings" component={SettingsScreen} />
      <SettingsStackNav.Screen name="PrivacyControls" component={PrivacyControlsScreen} />
      <SettingsStackNav.Screen name="Onboarding" component={OnboardingScreen} />
    </SettingsStackNav.Navigator>
  );
}

export default function MainNavigator() {
  return (
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#475569',
          tabBarInactiveTintColor: '#9CA3AF',
          tabBarStyle: {
            backgroundColor: '#ffffff',
            borderTopWidth: 1,
            borderTopColor: '#e5e7eb',
            elevation: 0,
            shadowOpacity: 0,
          },
        }}
      >
        <Tab.Screen
          name="Today"
          component={TodayStack}
          options={{
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Conversations"
          component={ConversationsStack}
          options={{
            tabBarIcon: ({ color, size }) => (
              <MessageSquare size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="People"
          component={PeopleStack}
          options={{
            tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsStack}
          options={{
            tabBarIcon: ({ color, size }) => (
              <Settings size={size} color={color} />
            ),
          }}
        />
      </Tab.Navigator>
  );
}
