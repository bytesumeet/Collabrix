import { z } from "zod";
export { parseValidatedBody, parseValidatedParams } from "../../utils/validation.util";

const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(3, "Email is required")
  .max(255, "Email must be at most 255 characters")
  .pipe(z.email("Invalid email address"));

const passwordSchema = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,128}$/,
    "Password must include uppercase, lowercase, number, and special character with no spaces",
  );

const usernameSchema = z
  .string({ error: "Username is required" })
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(50, "Username must be at most 50 characters")
  .regex(
    /^(?!.*\.\.)(?!.*\.$)(?!\d+$)[a-zA-Z0-9_][a-zA-Z0-9._]{2,49}$/,
    "Username can only contain letters, numbers, underscores, and single dots (not at the start or end, and not all digits)",
  );

export const registerUserSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const updateProfileSchema = z.object({
  username: usernameSchema,
});

export const loginUserSchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export const verifyEmailParamSchema = z.object({
  token: z
    .string({ error: "Verification token is required" })
    .trim()
    .regex(/^[0-9a-f]{64}$/i, "Invalid verification token"),
});

export const resendVerificationEmailSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordParamSchema = z.object({
  token: z
    .string({ error: "Reset token is required" })
    .trim()
    .regex(/^[0-9a-f]{64}$/i, "Invalid reset token"),
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export const changePasswordSchema = z
  .object({
    previousPassword: z
      .string({ error: "Previous password is required" })
      .min(1, "Previous password is required"),
    newPassword: passwordSchema,
  })
  .refine((data) => data.previousPassword !== data.newPassword, {
    message: "New password must be different from previous password",
    path: ["newPassword"],
  });

export type RegisterUserInput = z.infer<typeof registerUserSchema>;
export type LoginUserInput = z.infer<typeof loginUserSchema>;
export type VerifyEmailParamInput = z.infer<typeof verifyEmailParamSchema>;
export type ResendVerificationEmailInput = z.infer<typeof resendVerificationEmailSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordParamInput = z.infer<typeof resetPasswordParamSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
