import { apiRequest } from "@/lib/api-client";
import type {
  ForgotPasswordInput,
  ResendVerificationInput,
  SignInInput,
  SignUpInput,
  UpdateProfileInput,
} from "@/schemas/auth.schema";
import type { AuthUser } from "@/types/auth";

export const authService = {
  signUp: (payload: SignUpInput) =>
    apiRequest<AuthUser>("/api/v1/users/sign-up", {
      method: "POST",
      body: payload,
    }),

  signIn: (payload: SignInInput) =>
    apiRequest<AuthUser>("/api/v1/users/sign-in", {
      method: "POST",
      body: payload,
    }),

  signOut: () =>
    apiRequest<null>("/api/v1/users/sign-out", {
      method: "POST",
    }),

  getCurrentUser: () =>
    apiRequest<AuthUser>("/api/v1/users/me", {
      method: "GET",
    }),

  updateProfile: (payload: UpdateProfileInput) =>
    apiRequest<AuthUser>("/api/v1/users/me", {
      method: "PATCH",
      body: payload,
    }),

  changePassword: (payload: {
    previousPassword: string;
    newPassword: string;
  }) =>
    apiRequest<null>("/api/v1/users/change-password", {
      method: "POST",
      body: payload,
    }),

  verifyEmail: (token: string) =>
    apiRequest<AuthUser>(`/api/v1/users/verify-email/${token}`, {
      method: "GET",
    }),

  resendVerificationEmail: (payload: ResendVerificationInput) =>
    apiRequest<null>("/api/v1/users/resend-verification-email", {
      method: "POST",
      body: payload,
    }),

  forgotPassword: (payload: ForgotPasswordInput) =>
    apiRequest<null>("/api/v1/users/forgot-password", {
      method: "POST",
      body: payload,
    }),

  resetPassword: (token: string, password: string) =>
    apiRequest<null>(`/api/v1/users/reset-password/${token}`, {
      method: "POST",
      body: { password },
    }),
};
