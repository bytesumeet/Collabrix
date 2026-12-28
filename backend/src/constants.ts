import {
  RESEND_RESET_PASSWORD_TEMPLATE_ID,
  RESEND_VERIFY_EMAIL_TEMPLATE_ID,
} from "./config/env";

export const STATUS_CODES = {
  // 2xx Success
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,

  // 4xx Client Errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,

  // 5xx Server Errors
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const EMAIL_TEMPLATE_ID = {
  VERIFY: RESEND_VERIFY_EMAIL_TEMPLATE_ID,
  RESET_PASSWORD: RESEND_RESET_PASSWORD_TEMPLATE_ID ?? "",
  INVITATION: "your-resend-invitation-template-id",
  WELCOME: "your-resend-welcome-template-id",
} as const;

export const PROJECT_STATUS = {
  PLANNING: "planning",
  ON_HOLD: "on_hold",
  COMPLETED: "completed",
} as const;

export const PROJECT_STATUS_VALUES = [
  PROJECT_STATUS.PLANNING,
  PROJECT_STATUS.ON_HOLD,
  PROJECT_STATUS.COMPLETED,
] as const;

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 90;
export const EMAIL_VERIFICATION_TTL_MS = 15 * 60 * 1000;
export const FORGOT_PASSWORD_TTL_MS = 15 * 60 * 1000;

export type EmailType = keyof typeof EMAIL_TEMPLATE_ID;

export type StatusCode = (typeof STATUS_CODES)[keyof typeof STATUS_CODES];

export type ProjectStatus = (typeof PROJECT_STATUS_VALUES)[number];
