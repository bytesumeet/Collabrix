class ApiError<T = null> extends Error {
  readonly statusCode: number;
  readonly data: T;
  readonly success: boolean;

  constructor(statusCode: number, message: string, data: T = null as T) {
    const errorMessage = message.trim().length > 0 ? message : "Something went wrong";
    super(errorMessage);

    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
    this.success = false;

    Error.captureStackTrace?.(this, ApiError);
  }
}

export { ApiError };
