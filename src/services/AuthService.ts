import { Amplify } from 'aws-amplify';
import {
  signUp,
  signIn,
  signOut,
  confirmSignUp,
  resetPassword,
  confirmResetPassword,
  getCurrentUser,
  fetchAuthSession,
} from 'aws-amplify/auth';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'us-east-1_EJO3D0fuk',
      userPoolClientId: '35e4rbgue0blu2c4k60n5tck60',
    },
  },
});

class AuthService {
  async signUp(
    email: string,
    password: string,
    name: string,
  ): Promise<{ needsConfirmation: boolean }> {
    const { nextStep } = await signUp({
      username: email,
      password,
      options: {
        userAttributes: { name },
      },
    });
    return {
      needsConfirmation: nextStep.signUpStep === 'CONFIRM_SIGN_UP',
    };
  }

  async confirmSignUp(email: string, code: string): Promise<void> {
    await confirmSignUp({ username: email, confirmationCode: code });
  }

  async signIn(
    email: string,
    password: string,
  ): Promise<{ userId: string; token: string }> {
    const { nextStep } = await signIn({ username: email, password });
    if (nextStep.signInStep !== 'DONE') {
      throw new Error(`Sign in requires additional step: ${nextStep.signInStep}`);
    }
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString() ?? '';
    const user = await getCurrentUser();
    return { userId: user.userId, token };
  }

  async signOut(): Promise<void> {
    await signOut();
  }

  async getCurrentUser(): Promise<{ userId: string; email: string } | null> {
    try {
      const user = await getCurrentUser();
      return {
        userId: user.userId,
        email: user.signInDetails?.loginId ?? '',
      };
    } catch {
      return null;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      const session = await fetchAuthSession();
      return session.tokens?.idToken?.toString() ?? null;
    } catch {
      return null;
    }
  }

  async resetPassword(email: string): Promise<void> {
    await resetPassword({ username: email });
  }

  async confirmResetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void> {
    await confirmResetPassword({
      username: email,
      confirmationCode: code,
      newPassword,
    });
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      await getCurrentUser();
      return true;
    } catch {
      return false;
    }
  }
}

export const auth = new AuthService();
