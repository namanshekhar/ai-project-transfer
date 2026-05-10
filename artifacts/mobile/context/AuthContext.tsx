import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  provider: "email" | "google" | "facebook";
  bio?: string;
  plan?: "free" | "pro" | "creator";
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: { name?: string; bio?: string }) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);
const AUTH_KEY = "@mogusai_user";
const ACCOUNTS_PREFIX = "@mogusai_account_";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(AUTH_KEY).then((data) => {
      if (data) {
        try { setUser(JSON.parse(data)); } catch {}
      }
      setIsLoading(false);
    });
  }, []);

  const saveUser = async (u: User) => {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(u));
    setUser(u);
  };

  const signIn = async (email: string, _password: string) => {
    const stored = await AsyncStorage.getItem(`${ACCOUNTS_PREFIX}${email}`);
    if (!stored) throw new Error("No account found. Please sign up.");
    const account = JSON.parse(stored) as { name: string; email: string };
    await saveUser({ id: `user_${email}`, name: account.name, email: account.email, provider: "email", plan: "free" });
  };

  const signUp = async (name: string, email: string, password: string) => {
    await AsyncStorage.setItem(`${ACCOUNTS_PREFIX}${email}`, JSON.stringify({ name, email, password }));
    await saveUser({ id: `user_${Date.now()}`, name, email, provider: "email", plan: "free" });
  };

  const signInWithGoogle = async () => {
    await saveUser({ id: `google_${Date.now()}`, name: "Google User", email: "user@gmail.com", provider: "google", plan: "free" });
  };

  const signInWithFacebook = async () => {
    await saveUser({ id: `facebook_${Date.now()}`, name: "Facebook User", email: "user@facebook.com", provider: "facebook", plan: "free" });
  };

  const signOut = async () => {
    await AsyncStorage.removeItem(AUTH_KEY);
    setUser(null);
  };

  const updateProfile = async (updates: { name?: string; bio?: string }) => {
    if (!user) return;
    const updated: User = { ...user, ...updates };
    await saveUser(updated);
    if (user.provider === "email" && updates.name) {
      const stored = await AsyncStorage.getItem(`${ACCOUNTS_PREFIX}${user.email}`);
      if (stored) {
        const account = JSON.parse(stored);
        await AsyncStorage.setItem(`${ACCOUNTS_PREFIX}${user.email}`, JSON.stringify({ ...account, name: updates.name }));
      }
    }
  };

  const changePassword = async (current: string, next: string) => {
    if (!user || user.provider !== "email") throw new Error("Password change only available for email accounts.");
    const stored = await AsyncStorage.getItem(`${ACCOUNTS_PREFIX}${user.email}`);
    if (!stored) throw new Error("Account not found.");
    const account = JSON.parse(stored) as { name: string; email: string; password?: string };
    if (account.password && account.password !== current) throw new Error("Current password is incorrect.");
    await AsyncStorage.setItem(`${ACCOUNTS_PREFIX}${user.email}`, JSON.stringify({ ...account, password: next }));
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signInWithGoogle, signInWithFacebook, signOut, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
