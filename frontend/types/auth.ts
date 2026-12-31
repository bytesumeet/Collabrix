export interface ApiResponse<T = null> {
  statusCode: number;
  message: string;
  data: T;
  success: boolean;
}

export interface ApiErrorData {
  field?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  emailSent?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
