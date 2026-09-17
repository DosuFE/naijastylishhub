"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { syncCartAfterAuth } from "@/features/cart/lib/sync-cart-after-auth";
import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { authService } from "@/services/auth.service";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "@/schemas/auth.schema";

export function useProfile() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: queryKeys.auth.profile,
    queryFn: authService.getProfile,
    staleTime: STALE_TIME.profile,
    // Without a token there is nobody to fetch, and the request would only
    // produce a guaranteed 401.
    enabled: isAuthenticated,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: async (session) => {
      queryClient.setQueryData(queryKeys.auth.profile, session.user);
      await syncCartAfterAuth(queryClient);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) => authService.register(input),
  });
}

export function useVerifyEmail(token: string | null) {
  return useQuery({
    queryKey: queryKeys.auth.verifyEmail(token ?? ""),
    queryFn: () => authService.verifyEmail(token!),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      // Everything cached was scoped to the previous session.
      queryClient.clear();
    },
  });
}

export function useSessions() {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: queryKeys.auth.sessions,
    queryFn: authService.listSessions,
    enabled: isAuthenticated,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tokenId: string) => authService.revokeSession(tokenId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.sessions });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => authService.forgotPassword(input),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { token: string; newPassword: ResetPasswordInput["newPassword"] }) =>
      authService.resetPassword(input),
  });
}
