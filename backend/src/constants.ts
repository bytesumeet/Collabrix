import {
  RESEND_INVITATION_TEMPLATE_ID,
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
  INVITATION: RESEND_INVITATION_TEMPLATE_ID ?? "",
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

export const PROJECT_ROLE = {
  OWNER: "project_owner",
  ADMIN: "project_admin",
  MEMBER: "member",
} as const;

export const PROJECT_ROLE_VALUES = [
  PROJECT_ROLE.OWNER,
  PROJECT_ROLE.ADMIN,
  PROJECT_ROLE.MEMBER,
] as const;

export const INVITATION_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
  EXPIRED: "expired",
  REVOKED: "revoked",
} as const;

export const INVITATION_STATUS_VALUES = [
  INVITATION_STATUS.PENDING,
  INVITATION_STATUS.ACCEPTED,
  INVITATION_STATUS.REJECTED,
  INVITATION_STATUS.EXPIRED,
  INVITATION_STATUS.REVOKED,
] as const;

export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
} as const;

export const TASK_STATUS_VALUES = [
  TASK_STATUS.TODO,
  TASK_STATUS.IN_PROGRESS,
  TASK_STATUS.COMPLETED,
] as const;

export const TASK_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
} as const;

export const TASK_PRIORITY_VALUES = [
  TASK_PRIORITY.LOW,
  TASK_PRIORITY.MEDIUM,
  TASK_PRIORITY.HIGH,
] as const;

export const TASK_ACTIVITY_EVENT = {
  TASK_CREATED: "task_created",
  TASK_UPDATED: "task_updated",
  STATUS_CHANGED: "status_changed",
  PRIORITY_CHANGED: "priority_changed",
  ASSIGNEE_CHANGED: "assignee_changed",
  TASK_COMPLETED: "task_completed",
  TASK_REOPENED: "task_reopened",
} as const;

export const TASK_ACTIVITY_EVENT_VALUES = [
  TASK_ACTIVITY_EVENT.TASK_CREATED,
  TASK_ACTIVITY_EVENT.TASK_UPDATED,
  TASK_ACTIVITY_EVENT.STATUS_CHANGED,
  TASK_ACTIVITY_EVENT.PRIORITY_CHANGED,
  TASK_ACTIVITY_EVENT.ASSIGNEE_CHANGED,
  TASK_ACTIVITY_EVENT.TASK_COMPLETED,
  TASK_ACTIVITY_EVENT.TASK_REOPENED,
] as const;

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 90;
export const EMAIL_VERIFICATION_TTL_MS = 15 * 60 * 1000;
export const FORGOT_PASSWORD_TTL_MS = 15 * 60 * 1000;
export const PROJECT_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type EmailType = keyof typeof EMAIL_TEMPLATE_ID;

export type StatusCode = (typeof STATUS_CODES)[keyof typeof STATUS_CODES];

export type ProjectStatus = (typeof PROJECT_STATUS_VALUES)[number];

export type ProjectRole = (typeof PROJECT_ROLE_VALUES)[number];

export type InvitationStatus = (typeof INVITATION_STATUS_VALUES)[number];

export type TaskStatus = (typeof TASK_STATUS_VALUES)[number];

export type TaskPriority = (typeof TASK_PRIORITY_VALUES)[number];

export type TaskActivityEventType = (typeof TASK_ACTIVITY_EVENT_VALUES)[number];
