import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi, bindAuthBridge } from '../api/client';
import type { UserProfile } from '../types/commerce';

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  scopes: string[];
  hydrating: boolean;
  login: (username: string, password: string) => Promise<void>;
  registerAndLogin: (payload: { username: string; password: string; email?: string; phone?: string }) => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  clearLocal: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      scopes: [],
      hydrating: false,

      async login(username: string, password: string) {
        const token = await authApi.login(username.trim(), password);
        set({ token });
        const [user, session] = await Promise.all([authApi.getUserInfo(), authApi.getSession()]);
        set({ user, scopes: session.scopes || [] });
      },

      async registerAndLogin(payload) {
        await authApi.register(payload);
        await get().login(payload.username, payload.password);
      },

      async refreshSession() {
        const token = get().token;
        if (!token) return;
        set({ hydrating: true });
        try {
          const [user, session] = await Promise.all([authApi.getUserInfo(), authApi.getSession()]);
          set({ user, scopes: session.scopes || [], hydrating: false });
        } catch {
          set({ token: null, user: null, scopes: [], hydrating: false });
        }
      },

      async logout() {
        try {
          if (get().token) {
            await authApi.logout();
          }
        } catch {
          // ignore network errors on logout
        }
        set({ token: null, user: null, scopes: [] });
      },

      clearLocal() {
        set({ token: null, user: null, scopes: [] });
      },
    }),
    {
      name: 'monoform_auth_v1',
      partialize: (state) => ({ token: state.token, user: state.user, scopes: state.scopes }),
    }
  )
);

bindAuthBridge(
  () => useAuthStore.getState().token,
  () => useAuthStore.getState().clearLocal()
);

export const hasScope = (scopes: string[], scope: string) => scopes.includes(scope);
export const isStaffUser = (scopes: string[]) =>
  scopes.includes('activity:manage') || scopes.includes('refund:write');
