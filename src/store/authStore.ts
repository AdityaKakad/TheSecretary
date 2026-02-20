import { create } from 'zustand';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  userId: string | null;
  email: string | null;
  token: string | null;
  setAuthenticated: (userId: string, email: string, token: string) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  isLoading: true,
  userId: null,
  email: null,
  token: null,

  setAuthenticated: (userId, email, token) =>
    set({ isAuthenticated: true, userId, email, token, isLoading: false }),

  setLoading: (loading) => set({ isLoading: loading }),

  clearAuth: () =>
    set({
      isAuthenticated: false,
      userId: null,
      email: null,
      token: null,
      isLoading: false,
    }),
}));
