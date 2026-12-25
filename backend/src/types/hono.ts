export type AuthUser = {
  id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
};

export type AppEnv = {
  Variables: {
    user: AuthUser;
  };
};
