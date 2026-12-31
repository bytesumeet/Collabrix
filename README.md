# Collabrix

**"Plan projects. Collaborate with your team. Submit work. Get it approved."**

Collabrix is a full-stack collaborative project management platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Bun**, **Hono**, **Drizzle ORM**, and **PostgreSQL (Neon)**.

---

## Core Features

### Authentication & Security
- **Account Lifecycle**: Registration with **Argon2id** password hashing, **Resend** email verification (15-minute SHA-256 hashed tokens), verified-email login enforcement, forgot/reset password, and authenticated profile (`/settings`) + password updates.
- **Session & Token Revocation**: `httpOnly` cookie-based JWT access tokens (1h) and refresh tokens (90d) with atomic refresh-token rotation and `tokenVersion`-based immediate revocation on sign-out, password change, and password reset.

### Projects, Members & Invitations
- **Project Management**: Create, update (via Project Settings), and delete projects (`planning`, `on_hold`, `completed`) with `dueDate` (`YYYY-MM-DD`) and `lastActivityAt` tracking.
- **Role-Based Access Control**: Three project roles — `project_owner`, `project_admin`, and `member` — enforced server-side on every endpoint.
- **Member Management**: Promote/demote between `project_admin` and `member`, remove members (automatically unassigning their project tasks), and send global role-change/removal notifications.
- **Invitations**: 7-day project invitations (`pending`, `accepted`, `rejected`, `expired`, `revoked`), resend preserving UUID, revoke, and resilient email-delivery status reporting (`emailSent`).
- **Project Completion Suggestion**: Automatically prompts the `project_owner` to mark a `planning` project as `completed` once all tasks (at least 1) reach `completed`.
- **Project Insights (`/projects/[projectId]/insights`)**: Real-time analytics with `7d` / `30d` / `all` date-range filtering, status donut chart, priority bar chart, deadline breakdown, submission stats, and team workload.

### Tasks, Work Submissions & Collaboration
- **Task Management (`/projects/[projectId]/tasks` & `/my-tasks`)**: Create, edit, assign, filter, sort, and drag-and-drop tasks across List and Kanban views. Enforces `task.dueDate <= project.dueDate`.
- **Work Submissions & Approval Gating**: Assignees submit text work (`pending_review` → `approved` / `changes_requested`) and resubmit when changes are requested. Submissions for `project_admin`-assigned tasks can only be reviewed by the `project_owner`. Tasks **cannot transition to `completed`** until their latest submission is `approved`. Database-level partial unique index prevents duplicate active submissions.
- **Comments & Activity Timeline**: Task comments (author edit; author/owner/admin delete) and chronological `task_activities` timeline + project/dashboard activity feeds.

### Calendar, Search, Notifications & Real-Time SSE
- **Calendar (`/calendar`)**: Month, Week, and Agenda views with overdue highlighting and client-side filters.
- **Workspace Search (`⌘K` / `Ctrl+K`)**: Global command palette searching accessible projects, tasks, and teammates.
- **Notifications & Deadline Reminders**: Notification Center (`/notifications`) + latest-5 bell dropdown with **Mark all read** and **Clear All** (`DELETE /api/v1/notifications`). Hourly Bun scheduler sends deduplicated **Due Tomorrow**, **Due Today**, and **Overdue** notifications.
- **Real-Time Updates (SSE)**: Authenticated Server-Sent Events (`GET /api/v1/realtime` via same-origin streaming route `/api/v1/realtime`) with 15s heartbeats, automatic reconnect, and targeted TanStack Query invalidations across projects, tasks, comments, submissions, invitations, members, and notifications.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query v5, React Hook Form, Zod, Zustand, Motion, Remix Icon
- **Backend**: Bun, Hono, Drizzle ORM, PostgreSQL (Neon Serverless), Zod, Resend

---

## Project Structure

```text
Collabrix/
├── backend/
│   ├── drizzle/                        # Drizzle SQL migrations
│   ├── drizzle.config.ts
│   ├── package.json
│   └── src/
│       ├── app.ts                      # Hono app, CORS, error handler & route mounting
│       ├── constants.ts                # Status codes, enums, token TTLs
│       ├── index.ts                    # Bun server entry point & deadline scheduler
│       ├── config/env.ts               # Zod-validated environment variables
│       ├── db/schema/                  # Drizzle PostgreSQL schemas & indexes
│       ├── middleware/auth.middleware.ts
│       ├── module/
│       │   ├── dashboard/
│       │   ├── notifications/          # Notifications CRUD + deadline reminder scheduler
│       │   ├── project-invitation/
│       │   ├── projectMembers/
│       │   ├── projects/               # Projects CRUD, activity feeds & insights
│       │   ├── realtime/               # SSE hub, route & event types
│       │   ├── search/
│       │   ├── task-collaborations/    # Comments & task activity timeline
│       │   ├── task-submissions/       # Work submissions & review workflow
│       │   ├── tasks/
│       │   └── users/
│       └── service/email.service.ts
└── frontend/
    ├── app/
    │   ├── (auth)/                     # Sign-in, sign-up, verify-email, forgot/reset password
    │   ├── (dashboard)/                # Dashboard, projects, tasks, calendar, notifications, settings
    │   ├── api/v1/realtime/route.ts    # Same-origin SSE streaming proxy
    │   └── invitations/[invitationId]/
    ├── components/                     # Modular UI, dashboard, project, task, calendar & landing components
    ├── hooks/                          # TanStack Query & SSE hooks
    ├── schemas/                        # Zod form validation schemas
    ├── services/                       # Typed API clients
    ├── stores/                         # Zustand UI/auth stores
    └── types/                          # Shared TypeScript interfaces
```

---

## Getting Started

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
| `RESEND_VERIFY_EMAIL_TEMPLATE_ID` | Yes | — | Resend template ID for email verification |
| `RESEND_RESET_PASSWORD_TEMPLATE_ID` | Optional | — | Resend template ID for password reset |
| `RESEND_INVITATION_TEMPLATE_ID` | Optional | — | Resend template ID for project invitations |
| `RESEND_EMAIL_FROM` | Optional | `Collabrix <noreply@sumits.dev>` | Sender email address |
| `PORT` | Optional | `3000` | HTTP server port (e.g. `8080`) |
| `NODE_ENV` | Optional | `development` | `development`, `test`, or `production` |
| `APP_URL` | Optional | `http://localhost:8080` | Frontend/app base URL for email links |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |

Run migrations and start the backend:

```sh
bun run db:migrate
bun run dev
```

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

Start the frontend dev server:

```sh
bun run dev
```

---

## Verification Commands

```sh
# Backend tests & typecheck
cd backend && bun test && bunx tsc --noEmit

# Frontend lint, typecheck & production build
cd frontend && bun run lint && bunx tsc --noEmit && bun run build
```
