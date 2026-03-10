'use client';

import { useEffect, useRef } from 'react';
import { authService } from '@/services/auth-service';
import { useAuthStore } from '@/store/auth-store';

/**
 * AuthProvider — must be rendered once at the root layout.
 *
 * Responsibility:
 * On every page load / browser refresh the Zustand in-memory state is reset,
 * so `isAuthenticated` starts as `false` even when the user has a valid
 * refresh token persisted in localStorage.
 *
 * This provider:
 *  1. Waits for the Zustand `persist` middleware to finish rehydrating the
 *     store from localStorage (refreshToken, user, roles, permissions).
 *  2. If a refreshToken is found → silently calls POST /auth/refresh to
 *     obtain a fresh access token and restores the authenticated session.
 *  3. If the refresh fails (token expired / revoked) → clears storage and
 *     lets ProtectedRoute redirect to /login.
 *  4. Always sets `isInitialized = true` when the attempt is complete so
 *     ProtectedRoute knows it can make a routing decision.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const hasAttempted = useRef(false);

    useEffect(() => {
        const attemptSessionRestore = async () => {
            // Guard: only run once per page lifecycle
            if (hasAttempted.current) return;
            hasAttempted.current = true;

            const state = useAuthStore.getState();

            // Session is already valid (e.g. normal navigation, no refresh occurred)
            if (state.isAuthenticated) {
                state.setInitialized(true);
                return;
            }

            // Nothing persisted → user was never logged in or already logged out
            if (!state.refreshToken) {
                state.setInitialized(true);
                return;
            }

            // We have a persisted refresh token — try to restore the session
            try {
                const response = await authService.refresh(state.refreshToken);

                if (response.success && response.data?.access_token) {
                    const { user, roles, permissions, refreshToken } = state;

                    if (user && refreshToken) {
                        // Restore full session: new access token + cached profile data
                        state.login(
                            user,
                            response.data.access_token,
                            refreshToken,
                            roles,
                            permissions,
                        );
                    } else {
                        // Refresh succeeded but there is no cached user profile.
                        // This should not happen in normal operation, but if it
                        // does we cannot restore safely → force re-login.
                        state.clearSession();
                    }
                } else {
                    // Backend returned a non-success body
                    state.clearSession();
                }
            } catch {
                // Refresh token is expired, revoked, or backend is unreachable.
                // Clear persisted data so the user sees the login page cleanly.
                state.clearSession();
            }
        };

        /**
         * Zustand's `persist` middleware re-hydrates from localStorage
         * asynchronously (deferred via Promise.resolve) to avoid SSR
         * hydration mismatches. We must wait for that process to finish
         * before reading `refreshToken` from the store.
         */
        type StoreWithPersist = typeof useAuthStore & {
            persist: {
                hasHydrated: () => boolean;
                onFinishHydration: (fn: () => void) => () => void;
            };
        };

        const storeWithPersist = useAuthStore as StoreWithPersist;

        if (storeWithPersist.persist.hasHydrated()) {
            // Already hydrated (can happen on client-only navigations)
            attemptSessionRestore();
        } else {
            // Subscribe to be notified when hydration completes
            const unsubscribe = storeWithPersist.persist.onFinishHydration(() => {
                attemptSessionRestore();
            });

            return unsubscribe;
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <>{children}</>;
}
