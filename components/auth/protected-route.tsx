"use client";

import { useAuthStore } from "@/store/auth-store";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Only make a routing decision AFTER the session-restore attempt
    // in AuthProvider has completed (isInitialized = true).
    // Without this guard, the store has isAuthenticated = false on every
    // page refresh (Zustand memory is reset) and would immediately redirect
    // to /login before the refresh-token flow has a chance to run.
    if (isInitialized && !isAuthenticated && pathname !== "/login") {
      router.replace("/login");
    }
  }, [isAuthenticated, isInitialized, pathname, router]);

  // Show a full-screen loader while AuthProvider is attempting to restore
  // the session from the persisted refresh token. This prevents the brief
  // flash of the login page that would otherwise occur on every hard refresh.
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground">Restoring session…</p>
        </div>
      </div>
    );
  }

  // Once initialized, if the user is not authenticated, render nothing while
  // the useEffect above triggers the redirect.
  if (!isAuthenticated && pathname !== "/login") {
    return null;
  }

  return <>{children}</>;
}
