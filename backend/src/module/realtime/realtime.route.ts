import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AppEnv } from "../../types/hono";
import { realtimeHub, type RealtimeClient } from "./realtime.hub";
import type { RealtimeEventMap, RealtimeEventName } from "./realtime.types";

const HEARTBEAT_INTERVAL_MS = 25_000;

export const realtimeRouter = new Hono<AppEnv>();

realtimeRouter.use("*", authMiddleware);

realtimeRouter.get("/", (c) => {
  const user = c.get("user");

  return streamSSE(c, async (stream) => {
    let closed = false;
    let eventCounter = 0;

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
          closed = true;
        }
      },
      close: () => {
        closed = true;
        void stream.close();
      },
    };

    const unregister = realtimeHub.register(client);

    await client.send("connected", {
      userId: user.id,
      connectedAt: new Date().toISOString(),
    });

    const heartbeat = setInterval(() => {
      if (closed) return;
      void stream
        .writeSSE({
          event: "ping",
          data: "",
        })
        .catch(() => {
          closed = true;
        });
    }, HEARTBEAT_INTERVAL_MS);

    await new Promise<void>((resolve) => {
      stream.onAbort(() => {
        closed = true;
        resolve();
      });
    });

    clearInterval(heartbeat);
    unregister();
  });
});
