import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  provider: "email" | "google" | "facebook";
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_KEY = "@mogusai_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(AUTH_KEY).then((data) => {
      if (data) {
        try {
          setUser(JSON.parse(data));
        } catch {}
      }
      setIsLoading(false);
    });
  }, []);

  const saveUser = async (u: User) => {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(u));
    setUser(u);
  };

  const signIn = async (email: string, _password: string) => {
    const stored = await AsyncStorage.getItem(`@mogusai_account_${email}`);
    if (!stored) throw new Error("No account found. Please sign up.");
    const account = JSON.parse(stored) as { name: string; email: string };
    const u: User = {
      id: `user_${email}`,
      name: account.name,
      email: account.email,
      provider: "email",
    };
    await saveUser(u);
  };

  const signUp = async (name: string, email: string, _password: string) => {
    await AsyncStorage.setItem(
      `@mogusai_account_${email}`,
      JSON.stringify({ name, email })
    );
    const u: User = {
      id: `user_${Date.now()}`,
      name,
      email,
      provider: "email",
    };
    await saveUser(u);
  };

  const signInWithGoogle = async () => {
    const u: User = {
      id: `google_${Date.now()}`,
      name: "Google User",
      email: "user@gmail.com",
      provider: "google",
    };
    await saveUser(u);
  };

  const signInWithFacebook = async () => {
    const u: User = {
      id: `facebook_${Date.now()}`,
      name: "Facebook User",
      email: "user@facebook.com",
      provider: "facebook",
    };
    await saveUser(u);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem(AUTH_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn,
        signUp,
        signInWithGoogle,
        signInWithFacebook,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
