# Collabrix

A collaborative project management platform built for teams to organize projects, manage tasks and subtasks, maintain project notes, and collaborate with role-based access control.

## What Collabrix Does

- **User Authentication & Verification** — Account registration with Argon2id password hashing, email verification via Resend, JWT access/refresh tokens stored in `httpOnly` cookies (with `Bearer` header support), and verified-email login enforcement.
- **Project & Team Management** *(planned)* — Create and manage projects, invite team members by email, and enforce role-based permissions (`Admin`, `Project Admin`, `Member`).
- **Tasks, Subtasks & Notes** *(planned)* — Track tasks (`Todo`, `In Progress`, `Done`) with assignees, subtasks, file attachments, and project notes.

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
│   ├── src/
│   │   ├── config/        # Zod-validated environment configuration
│   │   ├── db/            # Drizzle client & PostgreSQL schemas
│   │   ├── middleware/    # JWT authentication middleware
│   │   ├── module/users/  # User routes, controller, service & Zod schemas
│   │   ├── service/       # Email service (Resend)
│   │   └── utils/         # ApiError & ApiResponse helpers
│   └── PRD.md             # Product Requirements Document
└── frontend/              # Frontend application (upcoming)
```

## Implemented API Endpoints (`/api/v1/users`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/sign-up` | Public | Register a new user and send verification email |
| `POST` | `/sign-in` | Public | Sign in (requires verified email) and set auth cookies |
| `POST` | `/sign-out` | Protected | Clear refresh token and auth cookies |
| `POST` | `/refresh-token` | Cookie | Rotate and refresh access & refresh tokens |
| `GET` | `/verify-email/:token` | Public | Verify user email with 15-minute token |
| `POST` | `/resend-verification-email` | Public | Resend email verification link |
| `GET` | `/me` | Protected | Get the currently authenticated user |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- A PostgreSQL database (e.g. Neon)
- A [Resend](https://resend.com/) API key and email template ID

### Setup

1. **Install dependencies**

   ```sh
   cd backend
   bun install
   ```

2. **Configure environment variables**

   Create `backend/.env` with the required variables:

   ```env
   PORT=8080
   APP_URL=http://localhost:8080
   NODE_ENV=development
   DATABASE_URL=your_postgres_connection_string
   JWT_ACCESS_TOKEN_SECRET=your_access_token_secret
   JWT_REFRESH_TOKEN_SECRET=your_refresh_token_secret
   RESEND_API_KEY=your_resend_api_key
   RESEND_VERIFY_EMAIL_TEMPLATE_ID=your_resend_template_id
   RESEND_EMAIL_FROM=Collabrix <noreply@sumits.dev>
   ```

3. **Run database migrations**

   ```sh
   bun run db:generate
   bun run db:migrate
   ```

4. **Start the development server**

   ```sh
   bun run dev
   ```
