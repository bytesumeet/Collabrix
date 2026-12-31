import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AppEnv } from "../../types/hono";
import { realtimeHub, type RealtimeClient } from "./realtime.hub";
import type { RealtimeEventMap, RealtimeEventName } from "./realtime.types";

const HEARTBEAT_INTERVAL_MS = 15_000;

export const realtimeRouter = new Hono<AppEnv>();

realtimeRouter.use("*", authMiddleware);

realtimeRouter.get("/", (c) => {
  if (realtimeHub.isShuttingDown()) {
    return c.json(
      {
        statusCode: 503,
        message: "Server is shutting down",
        data: null,
        success: false,
      },
      503,
    );
  }

  const user = c.get("user");

  return streamSSE(c, async (stream) => {
    let closed = false;
    let eventCounter = 0;
    let resolveDone: (() => void) | null = null;

    const closeStream = () => {
      if (closed) return;
      closed = true;
      void stream.close();
      resolveDone?.();
    };

    const client: RealtimeClient = {
      id: crypto.randomUUID(),
      userId: user.id,
      send: async <K extends RealtimeEventName>(
        event: K,
        data: RealtimeEventMap[K],
      ) => {
        if (closed) return;
        try {
          eventCounter += 1;
          await stream.writeSSE({
            id: String(eventCounter),
            event,
            data: JSON.stringify(data),
          });
        } catch {
          closeStream();
        }
      },
      close: closeStream,
    };

    const unregister = realtimeHub.register(client);

    await client.send("connected", {
      userId: user.id,
      connectedAt: new Date().toISOString(),
    });

    const tokenExp = c.get("tokenExp");

    const heartbeat = setInterval(() => {
      if (closed) return;
      if (
        typeof tokenExp === "number" &&
        Math.floor(Date.now() / 1000) >= tokenExp
      ) {
        closeStream();
        return;
      }
      void stream
        .writeSSE({
          event: "ping",
          data: "",
        })
        .catch(() => {
          closeStream();
        });
    }, HEARTBEAT_INTERVAL_MS);

    await new Promise<void>((resolve) => {
      resolveDone = resolve;
      if (closed) {
        resolve();
        return;
      }
      stream.onAbort(() => {
        closed = true;
        resolve();
      });
    });

    clearInterval(heartbeat);
    unregister();
  });
});
