import "dotenv/config";
import app from "./app";
import { connectDB } from "./db";
import { PORT } from "./config/env";

async function startServer() {
  try {
    await connectDB();
    Bun.serve({
      fetch: app.fetch,
      port: PORT,
    });
    console.log(`Server is running on http://localhost:${PORT}`);
  } catch (error: unknown) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();
