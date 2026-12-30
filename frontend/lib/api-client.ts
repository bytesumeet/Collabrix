import type { ApiErrorData, ApiResponse } from "@/types/auth";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiClientError extends Error {
  statusCode: number;
  data: ApiErrorData | null;

  constructor(
    statusCode: number,
    message: string,
    data: ApiErrorData | null = null
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

let refreshPromise: Promise<boolean> | null = null;

export async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/api/v1/users/refresh-token`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

const SKIP_REFRESH_PATHS = new Set([
  "/api/v1/users/sign-in",
  "/api/v1/users/sign-up",
  "/api/v1/users/refresh-token",
  "/api/v1/users/forgot-password",
  "/api/v1/users/resend-verification-email",
]);

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, headers, skipRefresh, ...rest } = options;

  const execute = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      credentials: "include",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response = await execute();

  if (
    response.status === 401 &&
    !skipRefresh &&
    !SKIP_REFRESH_PATHS.has(path)
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      response = await execute();
    }
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new ApiClientError(
      payload?.statusCode ?? response.status,
      payload?.message ?? "Something went wrong. Please try again.",
      (payload?.data as ApiErrorData | null) ?? null
    );
  }

  return payload;
}
