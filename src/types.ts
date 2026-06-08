export interface User {
  id: number;
  username: string;
  password: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  is_admin: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  username: string;
  password: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  is_admin?: number;
  is_active?: number;
}

export interface UpdateUserInput {
  username?: string;
  password?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  is_admin?: number;
  is_active?: number;
}

declare module 'express-session' {
  interface SessionData {
    userId?: number;
    username?: string;
    isAdmin?: boolean;
  }
}
