'use client';

import { useEffect, useRef } from 'react';
import { authService } from '@/services/auth-service';
import { useAuthStore } from '@/store/auth-store';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const hasAttempted = useRef(false);

    useEffect(() => {
        const attemptSessionRestore = async () => {
            if (hasAttempted.current) return;
            hasAttempted.current = true;

            const state = useAuthStore.getState();

            if (state.isAuthenticated && state.accessToken) {
                state.setInitialized(true);
                return;
            }

            if (!state.refreshToken) {
                state.setInitialized(true);
                return;
            }

            try {
                const response = await authService.refresh(state.refreshToken);

                if (response.success && response.data?.access_token) {
                    const latestState = useAuthStore.getState();
                    const { user, roles, permissions, refreshToken } = latestState;

                    if (user && refreshToken) {
                        latestState.login(
                            user,
                            response.data.access_token,
                            refreshToken,
                            roles,
                            permissions,
                        );
                    } else {
                        latestState.clearSession();
                    }
                } else {
                    useAuthStore.getState().clearSession();
                }
            } catch {
                useAuthStore.getState().clearSession();
            } finally {
                useAuthStore.getState().setInitialized(true);
            }
        };

        type StoreWithPersist = typeof useAuthStore & {
            persist: {
                hasHydrated: () => boolean;
                onFinishHydration: (fn: () => void) => () => void;
            };
        };

        const storeWithPersist = useAuthStore as StoreWithPersist;

        if (storeWithPersist.persist.hasHydrated()) {
            void attemptSessionRestore();
        } else {
            const unsubscribe = storeWithPersist.persist.onFinishHydration(() => {
                void attemptSessionRestore();
            });

            return unsubscribe;
        }
    }, []);

    return <>{children}</>;
}
