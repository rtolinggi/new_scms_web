import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { User } from "@/types/user";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  roles: string[];
  permissions: string[];
  isAuthenticated: boolean;
  /**
   * isInitialized tracks whether the session-restore attempt on page load
   * has completed (success OR failure). ProtectedRoute waits for this before
   * deciding to redirect to /login, preventing a false logout on refresh.
   * This flag is intentionally NOT persisted.
   */
  isInitialized: boolean;

  // Actions
  login: (
    userData: User,
    accessToken: string,
    refreshToken: string,
    roles: string[],
    permissions: string[],
  ) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  setRefreshToken: (token: string | null) => void;
  clearSession: () => void;
  setInitialized: (value: boolean) => void;
  hasPermission: (permissionCode: string) => boolean;
  hasRole: (roleName: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      roles: [],
      permissions: [],
      isAuthenticated: false,
      isInitialized: false,

      login: (userData, accessToken, refreshToken, roles, permissions) =>
        set({
          user: userData,
          accessToken,
          refreshToken,
          roles,
          permissions,
          isAuthenticated: true,
          isInitialized: true,
        }),

      logout: () => {
        get().clearSession();
      },

      setUser: (user: User) => set({ user }),

      setToken: (token: string) => set({ accessToken: token }),

      setRefreshToken: (token: string | null) => set({ refreshToken: token }),

      setInitialized: (value: boolean) => set({ isInitialized: value }),

      clearSession: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          roles: [],
          permissions: [],
          isAuthenticated: false,
          isInitialized: true,
        }),

      hasPermission: (permissionCode: string) => {
        return (get().permissions || []).includes(permissionCode);
      },

      hasRole: (roleName: string) => {
        return (get().roles || []).includes(roleName);
      },
    }),
    {
      name: "scms-auth-session",
      storage: createJSONStorage(() => localStorage),
      /**
       * Only persist the minimum data needed to restore a session:
       * - refreshToken  → sent to /auth/refresh to obtain a new access token
       * - user          → used to repopulate user profile without an extra API call
       * - roles         → used to restore RBAC guards before /auth/me is called
       * - permissions   → same as roles
       *
       * accessToken is intentionally excluded (memory-only, short-lived).
       * isAuthenticated is intentionally excluded (derived at runtime).
       * isInitialized  is intentionally excluded (runtime flag, always false on boot).
       */
      partialize: (state) => ({
        refreshToken: state.refreshToken,
        user: state.user,
        roles: state.roles,
        permissions: state.permissions,
      }),
    },
  ),
);
