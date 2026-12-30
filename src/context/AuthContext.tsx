"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useContext } from "react";

// Kept apart from AuthProvider, so the demo never loads the database client.

export interface AuthValue {
  user: User;
  displayName: string;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
