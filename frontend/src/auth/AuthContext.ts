import { createContext } from "react";
import type { User } from "../api/types.ts";

export type RegisterData = {
  email: string;
  password: string;
  full_name: string;
};

export type AuthState = {
  user: User | null;
  /** True while a saved token is being checked on page load. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
};

export const AuthContext = createContext<AuthState | null>(null);
