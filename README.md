# Collabrix

A collaborative project management platform built for teams to organize projects, manage tasks, invite members, and track progress with role-based access control.

## What Collabrix Does

- **User Authentication & Account Security** — Registration with Argon2id password hashing, email verification via Resend, JWT access/refresh tokens in `httpOnly` cookies (with `Bearer` header support), forgot/reset password, change password, and verified-email login enforcement.
- **Projects & Role-Based Team Management** — Create and manage projects (`planning`, `on_hold`, `completed`), invite collaborators by email with 7-day expiring invitations (accept/reject), and manage roles (`project_owner`, `project_admin`, `member`).
- **Task Tracking** — Create, list, view, update, and delete project tasks with status (`todo`, `in_progress`, `completed`), priority (`low`, `medium`, `high`), due dates, project-member assignees, and personal assigned tasks.
- **Dashboard** — Overview metrics (total projects, assigned tasks by status, overdue & due-soon counts), recent projects, and recently updated assigned tasks.
- **Subtasks, Project Notes & File Uploads** *(planned)* — Subtasks, project notes, Cloudinary avatars, and Cloudflare R2 task attachments.

## Tech Stack

- **Runtime:** [Bun](https://bun.sh/)
- **Backend Framework:** [Hono](https://hono.dev/)
- **Database & ORM:** PostgreSQL ([Neon Serverless](https://neon.tech/)) + [Drizzle ORM](https://orm.drizzle.team/)
- **Validation:** [Zod](https://zod.dev/)
- **Email:** [Resend](https://resend.com/)

## Project Structure

```text
Collabrix/
├── backend/
│   ├── drizzle/                  # Generated SQL migrations
│   ├── src/
│   │   ├── config/               # Zod-validated environment configuration
│   │   ├── db/schema/            # Drizzle PostgreSQL schemas
│   │   ├── middleware/           # JWT authentication middleware
│   │   ├── module/
│   │   │   ├── dashboard/        # Dashboard overview, recent projects & tasks
│   │   │   ├── project-invitation/ # Invitation creation, accept, reject & listing
│   │   │   ├── projectMembers/   # Member listing, role updates & removal
│   │   │   ├── projects/         # Project CRUD
│   │   │   ├── tasks/            # Task CRUD & assigned tasks
│   │   │   └── users/            # Auth, verification & password management
│   │   ├── service/              # Email service (Resend)
│   │   └── utils/                # ApiError, ApiResponse & Zod validation helpers
│   └── PRD.md                    # Product Requirements Document
└── frontend/                     # Frontend application (upcoming)
```

## Implemented API Endpoints (`/api/v1`)

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server health status & uptime |

### Users (`/api/v1/users`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/sign-up` | Public | Register a new user and send verification email |
| `POST` | `/sign-in` | Public | Sign in (requires verified email) and set auth cookies |
| `POST` | `/sign-out` | Protected | Clear refresh token and auth cookies |
| `POST` | `/refresh-token` | Cookie | Rotate and refresh access & refresh tokens |
| `GET` | `/verify-email/:token` | Public | Verify user email with 15-minute token |
| `POST` | `/resend-verification-email` | Public | Resend email verification link |
| `POST` | `/forgot-password` | Public | Send password reset email |
| `POST` | `/reset-password/:token` | Public | Reset password with token |
| `POST` | `/change-password` | Protected | Change password using previous password |
| `GET` | `/me` | Protected | Get the currently authenticated user |

### Projects (`/api/v1/projects`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Protected | List all projects the user belongs to |
| `POST` | `/` | Protected | Create a project and assign creator as `project_owner` |
| `GET` | `/:projectId` | Protected | Get project details & members (members only) |
| `PATCH` | `/:projectId` | Protected | Update project details (`project_owner` only) |
| `DELETE` | `/:projectId` | Protected | Delete project (`project_owner` only) |

### Project Members (`/api/v1/projects`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/:projectId/members` | Protected | List project members (members only) |
| `PATCH` | `/:projectId/members/:targetUserId/role` | Protected | Update member role (`project_owner` only) |
| `DELETE` | `/:projectId/members/:targetUserId` | Protected | Remove member (`project_owner` / `project_admin`) |

### Project Invitations (`/api/v1`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/project-invitations/me` | Protected | List pending non-expired invitations for current user |
| `POST` | `/projects/:projectId/invitations` | Protected | Invite user to project (`project_owner` / `project_admin`) |
| `POST` | `/project-invitations/:invitationId/accept` | Protected | Accept invitation and join as `member` |
| `POST` | `/project-invitations/:invitationId/reject` | Protected | Reject invitation |

### Tasks (`/api/v1`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/tasks/me` | Protected | List tasks assigned to current user |
| `GET` | `/projects/:projectId/tasks` | Protected | List project tasks (members only) |
| `GET` | `/projects/:projectId/tasks/:taskId` | Protected | Get task details (members only) |
| `POST` | `/projects/:projectId/tasks` | Protected | Create task (`project_owner` / `project_admin`) |
| `PATCH` | `/projects/:projectId/tasks/:taskId` | Protected | Update task (`project_owner` / `project_admin`) |
| `DELETE` | `/projects/:projectId/tasks/:taskId` | Protected | Delete task (`project_owner` / `project_admin`) |

### Dashboard (`/api/v1/dashboard`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Protected | Overview stats, recent projects, and recent assigned tasks |
| `GET` | `/recent-projects` | Protected | 5 most recently created projects |
| `GET` | `/recent-tasks` | Protected | 5 most recently updated assigned tasks |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- A PostgreSQL database (e.g. Neon)
- A [Resend](https://resend.com/) API key and email template IDs

### Setup

1. **Install dependencies**

   ```sh
   cd backend
   bun install
   ```

2. **Configure environment variables**

   Create `backend/.env`:

   ```env
   PORT=8080
   APP_URL=http://localhost:8080
   CORS_ORIGIN=http://localhost:5173
   NODE_ENV=development
   DATABASE_URL=your_postgres_connection_string
   JWT_ACCESS_TOKEN_SECRET=your_access_token_secret
   JWT_REFRESH_TOKEN_SECRET=your_refresh_token_secret
   RESEND_API_KEY=your_resend_api_key
   RESEND_VERIFY_EMAIL_TEMPLATE_ID=your_verify_template_id
   RESEND_RESET_PASSWORD_TEMPLATE_ID=your_reset_password_template_id
   RESEND_INVITATION_TEMPLATE_ID=your_invitation_template_id
   RESEND_EMAIL_FROM=Collabrix <noreply@sumits.dev>
   ```

3. **Push schema / run migrations**

   ```sh
   bunx drizzle-kit push
   ```

4. **Start the development server**

   ```sh
   bun run dev
   ```
