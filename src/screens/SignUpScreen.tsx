import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { auth } from '../services/AuthService';
import { useAuthStore } from '../store/authStore';
import type { AuthStackParamList } from '../navigation/AuthNavigator';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'SignUp'>;

function validatePassword(pw: string): string[] {
  const issues: string[] = [];
  if (pw.length < 8) issues.push('At least 8 characters');
  if (!/[A-Z]/.test(pw)) issues.push('One uppercase letter');
  if (!/[a-z]/.test(pw)) issues.push('One lowercase letter');
  if (!/[0-9]/.test(pw)) issues.push('One digit');
  return issues;
}

export default function SignUpScreen() {
  const navigation = useNavigation<Navigation>();
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showVerification, setShowVerification] = useState(false);
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const passwordIssues = password ? validatePassword(password) : [];
  const passwordsMatch = confirmPassword ? password === confirmPassword : true;

  useEffect(() => {
    if (code.length === 6) {
      handleVerify(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (passwordIssues.length > 0) {
      setError('Please fix password requirements.');
      return;
    }
    if (!passwordsMatch) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const { needsConfirmation } = await auth.signUp(
        email.trim(),
        password,
        name.trim(),
      );
      if (needsConfirmation) {
        setShowVerification(true);
      } else {
        await autoSignIn();
      }
    } catch (e: any) {
      setError(e?.message ?? 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (verificationCode: string) => {
    setError('');
    setVerifying(true);
    try {
      await auth.confirmSignUp(email.trim(), verificationCode);
      await autoSignIn();
    } catch (e: any) {
      setCode('');
      setError(e?.message ?? 'Verification failed. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const autoSignIn = async () => {
    const { userId, token } = await auth.signIn(email.trim(), password);
    setAuthenticated(userId, email.trim(), token);
  };

  if (showVerification) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            className="flex-row items-center px-4 pt-2 pb-4"
            onPress={() => setShowVerification(false)}
          >
            <ChevronLeft size={20} color="#475569" />
            <Text className="text-slate-600 text-base ml-1">Back</Text>
          </Pressable>

          <View className="flex-1 justify-center px-6">
            <Text className="text-2xl font-semibold text-gray-900 text-center mb-2">
              Verify Email
            </Text>
            <Text className="text-base text-gray-500 text-center mb-8">
              Enter the 6-digit code sent to{'\n'}{email}
            </Text>

            <TextInput
              className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 text-center tracking-widest mb-4"
              placeholder="000000"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              maxLength={6}
              value={code}
              onChangeText={setCode}
              autoFocus
            />

            {error ? (
              <Text className="text-red-600 text-sm text-center mb-3">
                {error}
              </Text>
            ) : null}

            {verifying ? (
              <ActivityIndicator color="#475569" className="mt-4" />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          className="flex-row items-center px-4 pt-2 pb-4"
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={20} color="#475569" />
          <Text className="text-slate-600 text-base ml-1">Back</Text>
        </Pressable>

        <ScrollView
          className="flex-1"
          contentContainerClassName="px-6 pb-8"
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-2xl font-semibold text-gray-900 mb-8">
            Create Account
          </Text>

          <TextInput
            className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-3"
            placeholder="Name"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            value={name}
            onChangeText={setName}
          />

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
            className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-1"
            placeholder="Password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {passwordIssues.length > 0 && (
            <View className="mb-3 mt-1">
              {passwordIssues.map((issue) => (
                <Text key={issue} className="text-red-600 text-xs">
                  {issue}
                </Text>
              ))}
            </View>
          )}

          {passwordIssues.length === 0 && password.length > 0 && (
            <View className="mb-3" />
          )}

          <TextInput
            className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-1"
            placeholder="Confirm password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          {!passwordsMatch && (
            <Text className="text-red-600 text-xs mt-1 mb-3">
              Passwords do not match
            </Text>
          )}

          {passwordsMatch && <View className="mb-3" />}

          {error ? (
            <Text className="text-red-600 text-sm mb-3">{error}</Text>
          ) : null}

          <Pressable
            className="h-12 bg-slate-600 rounded-xl items-center justify-center mb-4"
            onPress={handleSignUp}
            disabled={loading}
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white text-base font-medium">
                Create Account
              </Text>
            )}
          </Pressable>

          <View className="flex-row justify-center">
            <Text className="text-gray-500 text-sm">
              Already have an account?{' '}
            </Text>
            <Pressable onPress={() => navigation.goBack()}>
              <Text className="text-slate-600 text-sm font-medium">
                Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
