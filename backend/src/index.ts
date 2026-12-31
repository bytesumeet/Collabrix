import "dotenv/config";
import app from "./app";
import { connectDB, db } from "./db";
import { PORT } from "./config/env";
import { startTaskDeadlineScheduler } from "./module/notifications/taskDeadlineReminder.service";
import { realtimeHub } from "./module/realtime/realtime.hub";

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function closeDatabasePool(): Promise<void> {
  const maybeClient = (db as unknown as { $client?: { end?: () => Promise<void> } }).$client;
  if (typeof maybeClient?.end === "function") {
    await maybeClient.end();
  }
}

async function startServer() {
  let stopScheduler: (() => void) | null = null;
  let server: ReturnType<typeof Bun.serve> | null = null;
  let shutdownPromise: Promise<void> | null = null;

  const shutdown = (signal: string) => {
    if (shutdownPromise) {
      return shutdownPromise;
    }

    shutdownPromise = (async () => {
      console.log(`Received ${signal}. Starting graceful shutdown...`);
      let exitCode = 0;

      // 1. Stop scheduled background work immediately
      try {
        stopScheduler?.();
        stopScheduler = null;
      } catch (error) {
        console.error("Failed to stop deadline reminder scheduler:", error);
        exitCode = 1;
      }

      // 2. Reject new SSE registrations and close active SSE streams cleanly
      try {
        realtimeHub.beginShutdown();
      } catch (error) {
        console.error("Failed to shut down realtime hub:", error);
        exitCode = 1;
      }

      // 3. Stop accepting new HTTP connections and wait for in-flight requests
      if (server) {
        let forceTimer: ReturnType<typeof setTimeout> | null = null;
        try {
          const stopPromise = server.stop(false);
          const timeoutPromise = new Promise<void>((_, reject) => {
            forceTimer = setTimeout(() => {
              reject(new Error(`HTTP shutdown timed out after ${SHUTDOWN_TIMEOUT_MS}ms`));
            }, SHUTDOWN_TIMEOUT_MS);
          });
          await Promise.race([stopPromise, timeoutPromise]);
        } catch (error) {
          console.error("HTTP graceful stop failed, forcing close:", error);
          exitCode = 1;
          try {
            await server.stop(true);
          } catch (forceError) {
            console.error("HTTP forced stop failed:", forceError);
          }
        } finally {
          if (forceTimer) clearTimeout(forceTimer);
        }
      }

      // 4. Close database pool if exposed by the configured Neon serverless driver
      try {
        await closeDatabasePool();
      } catch (error) {
        console.error("Failed to close database pool:", error);
        exitCode = 1;
      }

      process.exit(exitCode);
    })();

    return shutdownPromise;
  };

  try {
    await connectDB();
    stopScheduler = startTaskDeadlineScheduler();
    server = Bun.serve({
      fetch: app.fetch,
      port: PORT,
      idleTimeout: 120,
    });
    console.log(`Server is running on http://localhost:${PORT}`);

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });
    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });
  } catch (error: unknown) {
    console.error("Server startup failed:", error);
    stopScheduler?.();
    await closeDatabasePool().catch((closeErr) => {
      console.error("Database cleanup after startup failure failed:", closeErr);
    });
    process.exit(1);
  }
}

startServer();
