import React, { useEffect, useState } from 'react';
import { StatusBar, ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import MainNavigator from './src/navigation/MainNavigator';
import AuthNavigator from './src/navigation/AuthNavigator';
import { useAuthStore } from './src/store/authStore';
import { useSettingsStore } from './src/store/settingsStore';
import { auth } from './src/services/AuthService';
import { conversationManager } from './src/services/ConversationManager';
import { syncEngine } from './src/services/SyncEngine';
import { db } from './src/services/DatabaseService';

function AppContent() {
  const { isAuthenticated, isLoading, setAuthenticated, setLoading } = useAuthStore();
  const { onboardingCompleted } = useSettingsStore();

  useEffect(() => {
    initializeApp();
  }, []);

  async function initializeApp() {
    setLoading(true);
    try {
      await db.initialize();

      const user = await auth.getCurrentUser();
      if (user) {
        const token = await auth.getToken();
        if (token) {
          setAuthenticated(user.userId, user.email, token);
          syncEngine.setAuthToken(token);
          syncEngine.startPeriodicSync();
        }
      }

      await conversationManager.initialize();
    } catch (e) {
      // App works offline without auth
    } finally {
      setLoading(false);
    }
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#475569" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthNavigator />;
  }

  return <MainNavigator />;
}

export default function App() {
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <NavigationContainer>
        <AppContent />
      </NavigationContainer>
    </>
  );
}
