class ApiResponse<T = null> {
  readonly statusCode: number;
  readonly message: string;
  readonly data: T;
  readonly success: boolean;
  constructor(statusCode: number, message: string, data: T = null as T) {
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.success = statusCode < 400;
  }
}

export { ApiResponse };
