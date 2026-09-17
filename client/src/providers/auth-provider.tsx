"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  isAuthenticatedFromAccessToken,
  shouldAttemptAuthRestoration,
  shouldClearAuthQueriesOnTransition,
} from "@/features/auth/lib/auth-session-state";
import { refreshSessionTokens } from "@/lib/refresh-session";
import { queryKeys } from "@/lib/query-client";
import { tokenStore } from "@/lib/token-store";
import type { AuthUser } from "@/types/auth";

export type AuthContextValue = {
  isAuthenticated: boolean;
  isInitializing: boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

function subscribeToAccessToken(onStoreChange: () => void) {
  return tokenStore.subscribe(() => {
    onStoreChange();
  });
}

function getAccessTokenSnapshot() {
  return tokenStore.getAccessToken();
}

function getServerAccessTokenSnapshot() {
  return null;
}

function clearAuthQueryData(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.removeQueries({ queryKey: queryKeys.auth.profile });
  queryClient.removeQueries({ queryKey: queryKeys.auth.sessions });
}

function resolveInitialAuthState(): { isInitializing: boolean } {
  if (typeof window === "undefined") {
    return { isInitializing: false };
  }

  return {
    isInitializing: shouldAttemptAuthRestoration(
      tokenStore.getAccessToken(),
      tokenStore.hasPersistedRefreshToken(),
    ),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const accessToken = useSyncExternalStore(
    subscribeToAccessToken,
    getAccessTokenSnapshot,
    getServerAccessTokenSnapshot,
  );
  const isAuthenticated = isAuthenticatedFromAccessToken(accessToken);
  const [{ isInitializing }, setAuthBootstrapState] = useState(resolveInitialAuthState);
  const wasAuthenticatedRef = useRef(isAuthenticated);
  const restoreAttemptedRef = useRef(false);

  useEffect(() => {
    if (restoreAttemptedRef.current || !isInitializing) {
      return;
    }

    restoreAttemptedRef.current = true;
    let cancelled = false;

    async function restoreSession() {
      try {
        const session = await refreshSessionTokens();
        queryClient.setQueryData<AuthUser>(queryKeys.auth.profile, session.user);
      } catch {
        tokenStore.clear();
      } finally {
        if (!cancelled) {
          setAuthBootstrapState({ isInitializing: false });
        }
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [isInitializing, queryClient]);

  useEffect(() => {
    const wasAuthenticated = wasAuthenticatedRef.current;

    if (shouldClearAuthQueriesOnTransition(wasAuthenticated, isAuthenticated)) {
      clearAuthQueryData(queryClient);
    }

    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated, queryClient]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isInitializing }}>
      {children}
    </AuthContext.Provider>
  );
}
