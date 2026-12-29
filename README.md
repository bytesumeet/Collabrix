# Collabrix

A collaborative project management backend built with **Bun**, **Hono**, **Drizzle ORM**, **PostgreSQL (Neon)**, **Zod**, and **Resend**.

## Features

### Implemented
- **Authentication & Account Security**
  - Registration with **Argon2id** password hashing and 15-minute **Resend** email verification tokens (SHA-256 hashed in DB).
  - Verified-email login enforcement (`403` until verified).
  - **JWT** access tokens (1 hour) and refresh tokens (90 days) stored in `httpOnly` cookies, with `Authorization: Bearer <token>` header fallback in `authMiddleware`.
  - Refresh token rotation, sign-out, forgot/reset password, and authenticated password change.
- **Projects & Role-Based Team Management**
  - Project CRUD (`planning`, `on_hold`, `completed`) with `dueDate` (`YYYY-MM-DD`).
  - Automatic `project_owner` membership creation inside a database transaction.
  - Invitation-based onboarding (`pending`, `accepted`, `rejected`, `expired`, 7-day expiry) with email notifications and concurrency-safe acceptance/rejection.
  - Role-based member management (`project_owner`, `project_admin`, `member`).
- **Tasks**
  - Project-scoped Task CRUD with `status` (`todo`, `in_progress`, `completed`), `priority` (`low`, `medium`, `high`), `dueDate`, and project-member `assignedTo` validation.
  - Personal assigned tasks endpoint (`GET /api/v1/tasks/me`) filtered by active project membership.
- **Dashboard**
  - Aggregated overview counts (`totalProjects`, `totalTasks`, `tasksByStatus`, `overdueTasks`, `dueSoonTasks` within 7 days), 5 most recent projects, and 5 most recently updated assigned tasks.

### Planned
- User avatars (Cloudinary)
- Task submissions & subtasks
- Project notes
- File uploads & task attachments (Cloudflare R2)
- Welcome email trigger
- Frontend application (`frontend/`)

## Tech Stack

- **Runtime:** [Bun](https://bun.sh/)
- **Framework:** [Hono](https://hono.dev/)
- **Database & ORM:** PostgreSQL ([Neon Serverless](https://neon.tech/)) + [Drizzle ORM](https://orm.drizzle.team/)
- **Validation:** [Zod](https://zod.dev/)
- **Email:** [Resend](https://resend.com/)

## Project Structure

```text
Collabrix/
├── backend/
│   ├── drizzle/                        # Generated Drizzle SQL migrations
│   ├── drizzle.config.ts               # Drizzle Kit configuration
│   ├── package.json
│   ├── PRD.md                          # Product Requirements Document
│   └── src/
│       ├── app.ts                      # Hono app, CORS, global error handler & route mounting
│       ├── constants.ts                # Status codes, enums, token TTLs & template IDs
│       ├── index.ts                    # Bun server entry point
│       ├── config/env.ts               # Zod-validated environment variables
│       ├── db/
│       │   ├── index.ts                # Drizzle Neon Serverless client
│       │   └── schema/                 # user, project, projectMember, projectInvitation, task
│       ├── middleware/auth.middleware.ts
│       ├── module/
│       │   ├── dashboard/              # controller, route, service
│       │   ├── project-invitation/     # controller, route, service, validation
│       │   ├── projectMembers/         # controller, route, service, validation
│       │   ├── projects/               # controller, route, service, validation
│       │   ├── tasks/                  # controller, route, service, validation
│       │   └── users/                  # controller, route, service, validation
│       ├── service/email.service.ts    # Resend template email sender
│       ├── types/hono.ts               # AppEnv & AuthUser types
│       └── utils/                      # apiError.util.ts, apiResponse.util.ts, validation.util.ts
└── frontend/                           # Upcoming frontend application
```

## API Reference (`/api/v1`)

### Response & Error Format

All endpoints return a consistent JSON envelope:

```json
{
  "statusCode": 200,
  "message": "Success message",
  "data": {},
  "success": true
}
```

Validation errors return `400` with `data` containing field-level issues:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "data": [
    { "field": "email", "reason": "Invalid email address" }
  ],
  "success": false
}
```

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Server health status, uptime, and timestamp |

### Users (`/api/v1/users`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/sign-up` | Public | Register user and send verification email |
| `POST` | `/sign-in` | Public | Sign in (requires verified email) and set auth cookies |
| `POST` | `/sign-out` | Protected | Clear stored refresh token and auth cookies |
| `POST` | `/refresh-token` | `refreshToken` cookie | Rotate `accessToken` and `refreshToken` cookies |
| `GET` | `/verify-email/:token` | Public | Verify email using 64-char hex token |
| `POST` | `/resend-verification-email` | Public | Resend verification email |
| `POST` | `/forgot-password` | Public | Send password reset email (15-min token) |
| `POST` | `/reset-password/:token` | Public | Reset password with token and revoke refresh token |
| `POST` | `/change-password` | Protected | Change password using `previousPassword` and `newPassword` |
| `GET` | `/me` | Protected | Get authenticated user profile |

### Projects (`/api/v1/projects`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Protected (Member) | List all projects the user belongs to with their role |
| `POST` | `/` | Protected | Create project and assign creator as `project_owner` |
| `GET` | `/:projectId` | Protected (Member) | Get project details and member list |
| `PATCH` | `/:projectId` | Protected (`project_owner`) | Update `title`, `description`, `status`, or `dueDate` |
| `DELETE` | `/:projectId` | Protected (`project_owner`) | Delete project (cascades memberships, invitations & tasks) |

### Project Members (`/api/v1/projects`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/:projectId/members` | Protected (Member) | List project members ordered by join date |
| `PATCH` | `/:projectId/members/:targetUserId/role` | Protected (`project_owner`) | Promote `member` to `project_admin` or demote to `member` |
| `DELETE` | `/:projectId/members/:targetUserId` | Protected (`project_owner` / `project_admin`) | Remove member (`project_admin` can only remove `member`; owner cannot be removed) |

### Project Invitations (`/api/v1`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/project-invitations/me` | Protected | List non-expired `pending` invitations for current user |
| `POST` | `/projects/:projectId/invitations` | Protected (`project_owner` / `project_admin`) | Send 7-day project invitation |
| `POST` | `/project-invitations/:invitationId/accept` | Protected (Recipient) | Accept invitation and join project as `member` |
| `POST` | `/project-invitations/:invitationId/reject` | Protected (Recipient) | Reject invitation |

### Tasks (`/api/v1`)
| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/tasks/me` | Protected | List tasks assigned to current user across their projects |
| `GET` | `/projects/:projectId/tasks` | Protected (Member) | List all tasks in a project (newest first) |
| `GET` | `/projects/:projectId/tasks/:taskId` | Protected (Member) | Get task details |
| `POST` | `/projects/:projectId/tasks` | Protected (`project_owner` / `project_admin`) | Create task (`assignedTo` must be a project member) |
| `PATCH` | `/projects/:projectId/tasks/:taskId` | Protected (`project_owner` / `project_admin`) | Partial update (`null` clears `description`, `assignedTo`, `dueDate`) |
| `DELETE` | `/projects/:projectId/tasks/:taskId` | Protected (`project_owner` / `project_admin`) | Delete task |

### Dashboard (`/api/v1/dashboard`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Protected | Overview counts, 5 recent projects, and 5 recent assigned tasks |
| `GET` | `/recent-projects` | Protected | 5 most recently created projects |
| `GET` | `/recent-tasks` | Protected | 5 most recently updated assigned tasks |

### Example Requests

**Sign up** (`POST /api/v1/users/sign-up`):
```json
{
  "username": "alice_dev",
  "email": "alice@example.com",
  "password": "Password@1"
}
```

**Create task** (`POST /api/v1/projects/:projectId/tasks`):
```json
{
  "title": "Set up CI pipeline",
  "description": "Add lint and test workflow",
  "priority": "high",
  "assignedTo": "550e8400-e29b-41d4-a716-446655440000",
  "dueDate": "2026-12-31T12:00:00.000Z"
}
```

## Getting Started

### 1. Install dependencies

```sh
cd backend
bun install
```

### 2. Configure environment variables

Create `backend/.env` (validated at startup by [env.ts](file:///home/sumit/Projects/Collabrix/backend/src/config/env.ts)):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_ACCESS_TOKEN_SECRET` | Yes | — | Secret for signing access JWTs |
| `JWT_REFRESH_TOKEN_SECRET` | Yes | — | Secret for signing refresh JWTs |
| `RESEND_API_KEY` | Yes | — | Resend API key |
| `RESEND_VERIFY_EMAIL_TEMPLATE_ID` | Yes | — | Resend template ID for email verification |
| `RESEND_RESET_PASSWORD_TEMPLATE_ID` | Optional | — | Resend template ID for password reset emails |
| `RESEND_INVITATION_TEMPLATE_ID` | Optional | — | Resend template ID for project invitations |
| `RESEND_EMAIL_FROM` | Optional | `Collabrix <noreply@sumits.dev>` | Sender email address |
| `PORT` | Optional | `3000` | HTTP server port (`1`–`65535`) |
| `NODE_ENV` | Optional | `development` | `development`, `test`, or `production` (`secure` cookies enabled in `production`) |
| `APP_URL` | Optional | `http://localhost:8080` | Base URL used in email links |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` | Allowed CORS origin(s), comma-separated; `credentials: true` is enabled |

### 3. Database setup

```sh
# Push schema directly (recommended for dev)
bunx drizzle-kit push

# Or generate and run SQL migrations
bun run db:generate
bun run db:migrate
```

### 4. Start the development server

```sh
bun run dev
```
