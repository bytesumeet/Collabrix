import type { NextRequest } from "next/server";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080";

export async function GET(request: NextRequest) {
  const cookie = request.headers.get("cookie") ?? "";
  const authorization = request.headers.get("authorization");

  const upstreamHeaders: Record<string, string> = {
    Accept: "text/event-stream",
  };
  if (cookie) {
    upstreamHeaders.cookie = cookie;
  }
  if (authorization) {
    upstreamHeaders.authorization = authorization;
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${BACKEND_URL}/api/v1/realtime`, {
      method: "GET",
      headers: upstreamHeaders,
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return new Response("Realtime upstream unavailable", { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  }

  const reader = upstream.body.getReader();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        if (value) {
          controller.enqueue(value);
        }
      } catch {
        controller.close();
      }
    },
    cancel() {
      void reader.cancel().catch(() => undefined);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
