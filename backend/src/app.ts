import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { userRouter } from "./module/users/user.route";
import { ApiError } from "./utils/apiError.util";
import { STATUS_CODES } from "./constants";

const app = new Hono();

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

app.route("/api/v1/users", userRouter);
export default app;
