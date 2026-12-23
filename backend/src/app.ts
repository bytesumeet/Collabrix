import { Hono } from "hono";
import { userRouter } from "./module/users/user.route";

const app = new Hono();
app.route("/api/v1/users", userRouter);
export default app;
