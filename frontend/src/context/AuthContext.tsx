import { createContext, useContext, useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import {
  changePassword as changePasswordRequest,
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest,
} from "../services/authService";
import type { UserProfile } from "../types/auth";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateProfile: (
    input: Partial<
      Pick<UserProfile, "username" | "email" | "first_name" | "last_name">
    >,
  ) => Promise<void>;
  changePassword: (input: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(identifier: string, password: string) {
    const result = await loginRequest(identifier, password);
    setUser(result.user);
  }

  async function register(input: {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
  }) {
    const result = await registerRequest(input);
    return result.user;
  }

  async function logout() {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }

  async function updateProfile(
    input: Partial<
      Pick<UserProfile, "username" | "email" | "first_name" | "last_name">
    >,
  ) {
    const result = await updateProfileRequest(input);
    setUser(result.user);
  }

  async function changePassword(input: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }) {
    await changePasswordRequest(input);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
