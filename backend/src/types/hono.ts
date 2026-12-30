export type AuthUser = {
  id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  createdAt?: Date;
};

export type AppEnv = {
  Variables: {
    user: AuthUser;
    tokenExp?: number;
  };
};
