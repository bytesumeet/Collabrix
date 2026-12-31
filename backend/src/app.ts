import { Hono } from "hono";
import { cors } from "hono/cors";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { userRouter } from "./module/users/user.route";
import { projectRouter } from "./module/projects/project.route";
import { projectMemberRouter } from "./module/projectMembers/projectMember.route";
import { projectInvitationRouter } from "./module/project-invitation/projectInvitation.route";
import { myTasksRouter, taskRouter } from "./module/tasks/task.route";
import { dashboardRouter } from "./module/dashboard/dashboard.route";
import { notificationRouter } from "./module/notifications/notification.route";
import { calendarRouter } from "./module/calendar/calendar.route";
import { realtimeRouter } from "./module/realtime/realtime.route";
import { searchRouter } from "./module/search/search.route";
import { ApiError } from "./utils/apiError.util";
import { ApiResponse } from "./utils/apiResponse.util";
import { STATUS_CODES } from "./constants";
import { CORS_ORIGIN } from "./config/env";
import { securityHeadersMiddleware } from "./middleware/securityHeaders.middleware";

const app = new Hono();

app.use("*", securityHeadersMiddleware);

const allowedOrigins = CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  "*",
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

app.onError((err, c) => {
  if (err instanceof ApiError) {
    return c.json(
      {
        statusCode: err.statusCode,
        message: err.message,
        data: err.data,
        success: err.success,
      },
      err.statusCode as ContentfulStatusCode,
    );
  }

  console.error("Unhandled error:", err);
  return c.json(
    {
      statusCode: STATUS_CODES.INTERNAL_SERVER_ERROR,
      message: "Internal server error",
      data: null,
      success: false,
    },
    STATUS_CODES.INTERNAL_SERVER_ERROR,
  );
});

app.get("/api/v1/health", (c) => {
  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Server is healthy", {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    }),
    STATUS_CODES.OK,
  );
});

app.route("/api/v1/users", userRouter);
app.route("/api/v1/projects", projectRouter);
app.route("/api/v1/projects", projectMemberRouter);
app.route("/api/v1/projects", taskRouter);
app.route("/api/v1/tasks", myTasksRouter);
app.route("/api/v1/dashboard", dashboardRouter);
app.route("/api/v1/notifications", notificationRouter);
app.route("/api/v1/realtime", realtimeRouter);
app.route("/api/v1/search", searchRouter);
app.route("/api/v1/calendar", calendarRouter);
app.route("/api/v1", projectInvitationRouter);
export default app;
