import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { ADMIN_EMAIL, ADMIN_DEFAULT_PASSWORD, ADMIN_NAME } from "@/constants/admin";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  provider: "email" | "google" | "facebook";
  bio?: string;
  plan?: "free" | "pro" | "creator";
  joinedAt?: string;
  isAdmin?: boolean;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  provider: string;
  plan: string;
  joinedAt: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: { name?: string; bio?: string }) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  updatePlan: (plan: "free" | "pro" | "creator") => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);
const AUTH_KEY = "@mogusai_user";
const ACCOUNTS_PREFIX = "@mogusai_account_";
const USERS_LIST_KEY = "@mogusai_users_list";

async function recordUserInList(user: User) {
  try {
    const raw = await AsyncStorage.getItem(USERS_LIST_KEY);
    const list: UserRecord[] = raw ? JSON.parse(raw) : [];
    const exists = list.some((u) => u.id === user.id);
    if (!exists) {
      list.push({
        id: user.id,
        name: user.name,
        email: user.email,
        provider: user.provider,
        plan: user.plan ?? "free",
        joinedAt: new Date().toISOString(),
      });
      await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(list));
    } else {
      const updated = list.map((u) =>
        u.id === user.id ? { ...u, plan: user.plan ?? "free", name: user.name } : u
      );
      await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(updated));
    }
  } catch {}
}

async function ensureAdminAccount() {
  const key = `${ACCOUNTS_PREFIX}${ADMIN_EMAIL}`;
  const existing = await AsyncStorage.getItem(key);
  if (!existing) {
    await AsyncStorage.setItem(
      key,
      JSON.stringify({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_DEFAULT_PASSWORD })
    );
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      await ensureAdminAccount();
      const data = await AsyncStorage.getItem(AUTH_KEY);
      if (data) {
        try { setUser(JSON.parse(data)); } catch {}
      }
      setIsLoading(false);
    };
    init();
  }, []);

  const saveUser = async (u: User) => {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(u));
    setUser(u);
    if (!u.isAdmin) await recordUserInList(u);
  };

  const signIn = async (email: string, password: string) => {
    const stored = await AsyncStorage.getItem(`${ACCOUNTS_PREFIX}${email}`);
    if (!stored) throw new Error("No account found. Please sign up.");
    const account = JSON.parse(stored) as { name: string; email: string; password?: string };
    if (account.password && account.password !== password) {
      throw new Error("Incorrect password.");
    }
    const isAdmin = email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    await saveUser({
      id: `user_${email}`,
      name: account.name,
      email: account.email,
      provider: "email",
      plan: "free",
      isAdmin,
      joinedAt: new Date().toISOString(),
    });
  };

  const signUp = async (name: string, email: string, password: string) => {
    const isAdmin = email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    await AsyncStorage.setItem(`${ACCOUNTS_PREFIX}${email}`, JSON.stringify({ name, email, password }));
    await saveUser({
      id: `user_${Date.now()}`,
      name,
      email,
      provider: "email",
      plan: "free",
      isAdmin,
      joinedAt: new Date().toISOString(),
    });
  };

  const signInWithGoogle = async () => {
    await saveUser({
      id: `google_${Date.now()}`,
      name: "Google User",
      email: "user@gmail.com",
      provider: "google",
      plan: "free",
      joinedAt: new Date().toISOString(),
    });
  };

  const signInWithFacebook = async () => {
    await saveUser({
      id: `facebook_${Date.now()}`,
      name: "Facebook User",
      email: "user@facebook.com",
      provider: "facebook",
      plan: "free",
      joinedAt: new Date().toISOString(),
    });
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

  const updatePlan = async (plan: "free" | "pro" | "creator") => {
    if (!user) return;
    await saveUser({ ...user, plan });
  };

  const isAdmin = user?.isAdmin === true || user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  return (
    <AuthContext.Provider value={{
      user, isLoading, isAdmin,
      signIn, signUp, signInWithGoogle, signInWithFacebook,
      signOut, updateProfile, changePassword, updatePlan,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
