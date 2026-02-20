import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { auth } from '../services/AuthService';
import { useAuthStore } from '../store/authStore';
import type { AuthStackParamList } from '../navigation/AuthNavigator';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'SignIn'>;

export default function SignInScreen() {
  const navigation = useNavigation<Navigation>();
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { userId, token } = await auth.signIn(email.trim(), password);
      setAuthenticated(userId, email.trim(), token);
    } catch (e: any) {
      setError(e?.message ?? 'Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="flex-1 justify-center px-6">
          <Text className="text-2xl font-semibold text-gray-900 text-center mb-2">
            TheSecretary
          </Text>
          <Text className="text-base text-gray-500 text-center mb-10">
            Your ambient conversation{'\n'}intelligence assistant
          </Text>

          <TextInput
            className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-3"
            placeholder="Email"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-4"
            placeholder="Password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {error ? (
            <Text className="text-red-600 text-sm mb-3">{error}</Text>
          ) : null}

          <Pressable
            className="h-12 bg-slate-600 rounded-xl items-center justify-center mb-4"
            onPress={handleSignIn}
            disabled={loading}
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white text-base font-medium">Sign In</Text>
            )}
          </Pressable>

          <Pressable
            className="items-center mb-6"
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text className="text-slate-600 text-sm">Forgot password?</Text>
          </Pressable>

          <View className="flex-row justify-center">
            <Text className="text-gray-500 text-sm">
              Don't have an account?{' '}
            </Text>
            <Pressable onPress={() => navigation.navigate('SignUp')}>
              <Text className="text-slate-600 text-sm font-medium">
                Sign up
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
