"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import type {
  ForgotPasswordInput,
  ResendVerificationInput,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
} from "@/schemas/auth.schema";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

export function useCurrentUser() {
  const setUser = useAuthStore((state) => state.setUser);
  const clearUser = useAuthStore((state) => state.clearUser);

  const query = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const response = await authService.getCurrentUser();
      return response.data;
    },
    retry: false,
  });

  React.useEffect(() => {
    if (query.isSuccess) {
      setUser(query.data);
    } else if (query.isError) {
      clearUser();
    }
  }, [query.isSuccess, query.isError, query.data, setUser, clearUser]);

  return query;
}

export function useSignIn() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (payload: SignInInput) => authService.signIn(payload),
    onSuccess: (response) => {
      setUser(response.data);
      queryClient.setQueryData(AUTH_QUERY_KEY, response.data);
    },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (payload: SignUpInput) => authService.signUp(payload),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((state) => state.clearUser);

  return useMutation({
    mutationFn: () => authService.signOut(),
    onSuccess: () => {
      clearUser();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== AUTH_QUERY_KEY[0],
      });
    },
  });
}

export function useVerifyEmail(token: string | null) {
  return useQuery({
    queryKey: ["auth", "verify-email", token],
    queryFn: () => authService.verifyEmail(token!),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useResendVerificationEmail() {
  return useMutation({
    mutationFn: (payload: ResendVerificationInput) =>
      authService.resendVerificationEmail(payload),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordInput) =>
      authService.forgotPassword(payload),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authService.resetPassword(token, password),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);

  return useMutation({
    mutationFn: (payload: UpdateProfileInput) =>
      authService.updateProfile(payload),
    onSuccess: async (response) => {
      setUser(response.data);
      queryClient.setQueryData(AUTH_QUERY_KEY, response.data);
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: { previousPassword: string; newPassword: string }) =>
      authService.changePassword(payload),
  });
}
