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
import { ChevronLeft } from 'lucide-react-native';
import { auth } from '../services/AuthService';
import type { AuthStackParamList } from '../navigation/AuthNavigator';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<Navigation>();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSendCode = async () => {
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await auth.resetPassword(email.trim());
      setCodeSent(true);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!code.trim() || !newPassword) {
      setError('Please enter the code and new password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await auth.confirmResetPassword(email.trim(), code.trim(), newPassword);
      navigation.navigate('SignIn');
    } catch (e: any) {
      setError(e?.message ?? 'Password reset failed.');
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
        <Pressable
          className="flex-row items-center px-4 pt-2 pb-4"
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={20} color="#475569" />
          <Text className="text-slate-600 text-base ml-1">Back</Text>
        </Pressable>

        <View className="flex-1 justify-center px-6">
          <Text className="text-2xl font-semibold text-gray-900 mb-2">
            {codeSent ? 'Reset Password' : 'Forgot Password'}
          </Text>
          <Text className="text-base text-gray-500 mb-8">
            {codeSent
              ? 'Enter the code sent to your email and your new password.'
              : 'Enter your email to receive a password reset code.'}
          </Text>

          {!codeSent ? (
            <>
              <TextInput
                className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-4"
                placeholder="Email"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />

              {error ? (
                <Text className="text-red-600 text-sm mb-3">{error}</Text>
              ) : null}

              <Pressable
                className="h-12 bg-slate-600 rounded-xl items-center justify-center"
                onPress={handleSendCode}
                disabled={loading}
                style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white text-base font-medium">
                    Send Reset Code
                  </Text>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <TextInput
                className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-3"
                placeholder="Verification code"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />

              <TextInput
                className="h-12 border border-gray-200 rounded-xl px-4 text-base text-gray-900 mb-4"
                placeholder="New password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                value={newPassword}
                onChangeText={setNewPassword}
              />

              {error ? (
                <Text className="text-red-600 text-sm mb-3">{error}</Text>
              ) : null}

              <Pressable
                className="h-12 bg-slate-600 rounded-xl items-center justify-center"
                onPress={handleResetPassword}
                disabled={loading}
                style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white text-base font-medium">
                    Reset Password
                  </Text>
                )}
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
