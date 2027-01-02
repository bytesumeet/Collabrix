# Collabrix

**"Manage projects. Collaborate with your team. Submit work. Get it approved."**

Collabrix is a full-stack project management and team collaboration platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Bun**, **Hono**, **Drizzle ORM**, and **PostgreSQL (Neon)**.

## Live Demo

- **Live App (Frontend):** [https://collabrix.sumits.dev](https://collabrix.sumits.dev)
- **Backend API:** [https://api.collabrix.sumits.dev](https://api.collabrix.sumits.dev)

---

## Features

### Authentication & Account Management
- **Account Lifecycle**: Registration with **Argon2id** password hashing (`Bun.password`), **Resend** email verification (15-minute SHA-256 hashed tokens), verified-email sign-in enforcement, forgot/reset password (15-minute SHA-256 hashed tokens), and authenticated profile/password updates (`/settings`).
- **Sessions & Revocation**: `httpOnly` cookie-based JWT access tokens (1 hour) and refresh tokens (90 days) with atomic rotation and `tokenVersion`-based revocation on sign-out, password change, and password reset.
- **Hardening**: Per-route rate limiting (`sign-in`, `sign-up`, `forgot-password`, `resend-verification`, `refresh-token`), defensive security headers middleware, and configurable `TRUST_PROXY` handling.

### Projects & Member Management
- **Projects**: Create, update (via Project Settings), and delete projects with `dueDate` (`YYYY-MM-DD`) and `lastActivityAt` tracking.
- **Role-Based Access Control**: Three project roles — `project_owner`, `project_admin`, and `member` — enforced server-side on every protected endpoint.
- **Member Management**: Promote/demote between `project_admin` and `member`, remove members (automatically unassigning their tasks in the project), and send role-change/removal notifications.
- **Completion Prompt**: Prompts the `project_owner` to mark a project as `completed` once all tasks (at least one) are completed.
- **Project Insights (`/projects/[projectId]/insights`)**: Analytics with `7d` / `30d` / `all` date-range filtering covering task status distribution, priority breakdown, deadlines, submission metrics, and team workload.

### Invitations (Incoming & Outgoing)
- **Incoming Invitations (`/invitations`)**: Dedicated page accessible from the main sidebar (with a live pending count badge that hides at zero) displaying **Pending**, **Accepted**, and **Rejected** invitations received by the authenticated user.
- **Outgoing Project Invitations (`/projects/[projectId]/invitations`)**: Separate project-level view for owners and admins featuring:
  - **Pending Project Invitations** with **Reinvite** (enforcing a **24-hour cooldown** per invitation on both backend and frontend) and **Revoke** actions.
  - **Sent Project Invitations** showing accepted and rejected invitation history.
- **Email Action Links (`/invitations/[invitationId]`)**: Supports `?action=accept` and `?action=reject` links from emails with authentication redirect preservation and explicit confirmation.
- **Resilient Delivery**: 7-day expiration, `emailSent` delivery status reporting, and version-controlled Resend HTML email templates in `backend/emails/`.

### Tasks, Work Submissions & Collaboration
- **Task Management (`/projects/[projectId]/tasks` & `/my-tasks`)**: Create, edit, delete, assign, filter, sort, and drag-and-drop tasks across List and Kanban views. Enforces `task.dueDate <= project.dueDate`.
- **Work Submissions & Review Workflow**: Assignees submit work (`pending_review` → `approved` / `changes_requested`) and resubmit after feedback. Submissions for `project_admin`-assigned tasks can only be reviewed by the `project_owner`. Tasks cannot transition to `completed` until their latest submission is `approved`.
- **Comments & Activity Feeds**: Task comments (author edit; author/owner/admin delete), chronological task activity timelines, project activity feeds, and dashboard recent activity.

### Calendar, Search, Notifications & Real-Time Updates
- **Calendar (`/calendar`)**: Month, Week, and Agenda views with overdue highlighting and filtering.
- **Workspace Search (`⌘K` / `Ctrl+K`)**: Global command palette searching accessible projects, tasks, and teammates.
- **Notifications & Deadline Reminders**: Notification Center (`/notifications`) plus a bell dropdown displaying **unread** notifications only, with **Mark as read**, **Mark all read**, single delete, and **Clear All**. An hourly Bun scheduler generates deduplicated **Due Tomorrow**, **Due Today**, and **Overdue** reminders.
- **Real-Time Updates (SSE)**: Authenticated Server-Sent Events (`GET /api/v1/realtime`, proxied same-origin via `frontend/app/api/v1/realtime/route.ts`) with heartbeats, automatic reconnect, and targeted TanStack Query invalidations.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Base UI, shadcn/ui, TanStack Query v5, React Hook Form, Zod v4, Zustand v5, Motion, Remix Icon
- **Backend**: Bun, Hono v5, Drizzle ORM, PostgreSQL (Neon Serverless), Zod v4, Resend

---

## Project Structure

```text
Collabrix/
├── backend/
│   ├── drizzle/                        # Drizzle SQL migrations
│   ├── emails/                         # Resend HTML templates (light/dark mode)
│   │   ├── project-invitation.html
│   │   ├── reset-password.html
│   │   └── verify-email.html
│   ├── drizzle.config.ts
│   ├── package.json
│   └── src/
│       ├── app.ts                      # Hono app, CORS, error handler & route mounting
│       ├── constants.ts                # Status codes, enums, token TTLs & cooldowns
│       ├── index.ts                    # Bun server entry point & deadline scheduler
│       ├── config/env.ts               # Zod-validated environment variables
│       ├── db/schema/                  # Drizzle PostgreSQL schemas & indexes
│       ├── middleware/
│       │   ├── auth.middleware.ts
│       │   ├── rateLimit.middleware.ts
│       │   └── securityHeaders.middleware.ts
│       ├── module/
│       │   ├── calendar/
│       │   ├── dashboard/
│       │   ├── notifications/          # Notifications CRUD + deadline reminder scheduler
│       │   ├── project-invitation/     # Incoming & outgoing invitations + 24h cooldown
│       │   ├── projectMembers/
│       │   ├── projects/               # Projects CRUD, activity feeds & insights
│       │   ├── realtime/               # SSE hub, route & event emitters
│       │   ├── search/
│       │   ├── task-collaborations/    # Comments & task activity timeline
│       │   ├── task-submissions/       # Work submissions & review workflow
│       │   ├── tasks/
│       │   └── users/
│       └── service/email.service.ts    # Resend template email sender
└── frontend/
    ├── app/
    │   ├── (auth)/                     # sign-in, sign-up, verify-email, forgot/reset-password
    │   ├── (dashboard)/                # dashboard, projects, my-tasks, invitations, calendar, notifications, settings
    │   ├── api/v1/realtime/route.ts    # Same-origin SSE streaming proxy
    │   └── invitations/[invitationId]/ # Email invitation response route
    ├── components/
    │   ├── auth/
    │   ├── calendar/
    │   ├── dashboard/                  # Sidebar, header, bell dropdown, command palette
    │   ├── invitations/                # Incoming invitations view
    │   ├── landing/
    │   ├── projects/                   # Overview, tasks, members, outgoing invitations, insights, settings
    │   ├── settings/
    │   ├── tasks/
    │   └── ui/
    ├── hooks/                          # TanStack Query & SSE hooks
    ├── lib/                            # API client & helpers
    ├── public/collabrix-logo.png       # PNG logo asset for email templates
    ├── schemas/                        # Zod validation schemas
    ├── services/                       # Typed API service clients
    ├── stores/                         # Zustand UI/auth stores
    └── types/                          # Shared TypeScript interfaces
```

---

## Installation & Setup

### Prerequisites
- [Bun](https://bun.sh) (v1.5+ recommended)
- A PostgreSQL database (e.g., [Neon](https://neon.tech))
- A [Resend](https://resend.com) account with email templates configured from `backend/emails/`

### 1. Backend Setup

```sh
cd backend
bun install
```

Create `backend/.env`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_ACCESS_TOKEN_SECRET` | Yes | — | Secret for signing access JWTs |
| `JWT_REFRESH_TOKEN_SECRET` | Yes | — | Secret for signing refresh JWTs |
| `RESEND_API_KEY` | Yes | — | Resend API key |
| `RESEND_VERIFY_EMAIL_TEMPLATE_ID` | Optional | — | Resend template ID for email verification |
| `RESEND_RESET_PASSWORD_TEMPLATE_ID` | Optional | — | Resend template ID for password reset |
| `RESEND_INVITATION_TEMPLATE_ID` | Optional | — | Resend template ID for project invitations |
| `RESEND_EMAIL_FROM` | Optional | `Collabrix <noreply@sumits.dev>` | Sender email address |
| `PORT` | Optional | `3000` | HTTP server port (set `8080` locally to match frontend rewrite default) |
| `NODE_ENV` | Optional | `development` | `development`, `test`, or `production` |
| `APP_URL` | Optional | `http://localhost:3000` | Frontend base URL used in email links |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `TRUST_PROXY` | Optional | `false` | Set `true` behind a reverse proxy for rate limiting by client IP |

Apply database migrations:

```sh
bun run db:migrate
```

*(Use `bun run db:generate` to generate new Drizzle migrations after schema changes.)*

### 2. Frontend Setup

```sh
cd frontend
bun install
```

Create `frontend/.env`:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8080
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Leave `NEXT_PUBLIC_API_URL` empty to route requests through Next.js same-origin rewrites (`/api/v1/*`), ensuring `httpOnly` auth cookies work cleanly.

---

## Running Locally

Start both servers in separate terminals:

```sh
# Backend
cd backend && bun run dev

# Frontend
cd frontend && bun run dev
```

Frontend runs at `http://localhost:3000` and proxies `/api/v1/*` to `NEXT_PUBLIC_BACKEND_URL` (e.g., `http://localhost:8080`).

### Verification Commands

```sh
# Backend tests
cd backend && bun test

# Frontend lint, typecheck & production build
cd frontend && bun run lint && bunx tsc --noEmit && bun run build
```

---

## API Overview

All API routes are mounted under `/api/v1`. Except where noted as public, routes require authentication via `httpOnly` JWT cookies (or `Authorization` header).

| Group | Base Path | Key Endpoints |
| --- | --- | --- |
| **Health** | `/api/v1/health` | `GET /` (public) |
| **Users & Auth** | `/api/v1/users` | `POST /sign-up`, `POST /sign-in`, `POST /sign-out`, `POST /refresh-token`, `GET /verify-email/:token`, `POST /resend-verification-email`, `POST /forgot-password`, `POST /reset-password/:token`, `POST /change-password`, `GET /me`, `PATCH /me` |
| **Dashboard** | `/api/v1/dashboard` | `GET /`, `GET /recent-projects`, `GET /recent-tasks`, `GET /recent-activity` |
| **Projects** | `/api/v1/projects` | `GET /`, `POST /`, `GET /:projectId`, `PATCH /:projectId`, `DELETE /:projectId`, `GET /:projectId/activity`, `GET /:projectId/insights` |
| **Members** | `/api/v1/projects/:projectId/members` | `GET /`, `PATCH /:targetUserId/role`, `DELETE /:targetUserId` |
| **Invitations** | `/api/v1` | `GET /project-invitations/me` (`?status=pending\|accepted\|rejected\|all`), `GET /project-invitations/:invitationId`, `POST /project-invitations/:invitationId/accept`, `POST /project-invitations/:invitationId/reject`, `GET /projects/:projectId/invitations`, `POST /projects/:projectId/invitations`, `POST /projects/:projectId/invitations/:invitationId/resend`, `DELETE /projects/:projectId/invitations/:invitationId` |
| **Tasks** | `/api/v1/projects/:projectId/tasks` & `/api/v1/tasks` | `GET /tasks/me`, `GET /`, `POST /`, `GET /:taskId`, `PATCH /:taskId`, `DELETE /:taskId` |
| **Comments & Activity** | `/api/v1/projects/:projectId/tasks/:taskId` | `GET /comments`, `POST /comments`, `PATCH /comments/:commentId`, `DELETE /comments/:commentId`, `GET /activity` |
| **Submissions** | `/api/v1/projects/:projectId/tasks/:taskId/submissions` | `GET /`, `GET /:submissionId`, `POST /`, `PATCH /:submissionId`, `PATCH /:submissionId/approve`, `PATCH /:submissionId/request-changes` |
| **Notifications** | `/api/v1/notifications` | `GET /`, `GET /unread-count`, `PATCH /read-all`, `PATCH /:notificationId/read`, `DELETE /`, `DELETE /:notificationId` |
| **Calendar** | `/api/v1/calendar` | `GET /` |
| **Search** | `/api/v1/search` | `GET /` |
| **Real-Time** | `/api/v1/realtime` | `GET /` (Server-Sent Events stream) |

---

## Authentication & Authorization

- **Email Verification Required**: Users must verify their email address before signing in.
- **Token Rotation & Revocation**: Refresh tokens are rotated atomically and hashed at rest; signing out, changing password, or resetting password increments `tokenVersion` to immediately invalidate existing tokens.
- **Role Enforcement**: Project-level actions are checked server-side against `project_owner`, `project_admin`, and `member` memberships.
- **Invitation Isolation**: Incoming invitation endpoints only return and allow responses for invitations addressed to the authenticated user. Outgoing management endpoints require `project_owner` or `project_admin`.

---

## Deployment

Collabrix is configured for separate frontend and backend deployments:

- **Frontend**: `https://collabrix.sumits.dev`
  - Set `NEXT_PUBLIC_BACKEND_URL=https://api.collabrix.sumits.dev`
  - Set `NEXT_PUBLIC_APP_URL=https://collabrix.sumits.dev`
  - Leave `NEXT_PUBLIC_API_URL=` empty for same-origin `/api/v1/*` rewrites and cookie forwarding.
- **Backend**: `https://api.collabrix.sumits.dev`
  - Set `APP_URL=https://collabrix.sumits.dev`
  - Set `CORS_ORIGIN=https://collabrix.sumits.dev`
  - Set `NODE_ENV=production` and `TRUST_PROXY=true` (when behind a reverse proxy).
  - Configure all required database, JWT, and Resend environment variables.
  - Upload the HTML templates from `backend/emails/` to Resend and map their template IDs in env.

---

## GitHub Repository Suggestions

- **Description:** Full-stack project management and team collaboration platform with tasks, work submissions, reviews, invitations, calendar, notifications, and real-time updates built with Next.js, Bun, Hono, Drizzle ORM, and PostgreSQL.
- **Topics:** `project-management`, `team-collaboration`, `task-management`, `typescript`, `nextjs`, `react`, `tailwindcss`, `bun`, `hono`, `drizzle-orm`, `postgresql`, `realtime`
