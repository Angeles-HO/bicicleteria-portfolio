export type UserRole = 'admin' | 'usuario';

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
}

export interface LoginResponse {
  user: AuthUser;
  message: string;
  resetToken?: string;
}
