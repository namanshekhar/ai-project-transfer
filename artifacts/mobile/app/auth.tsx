import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

type Mode = "signin" | "signup";

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn, signUp, signInWithGoogle, signInWithFacebook } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        if (!name) { setError("Name is required."); setLoading(false); return; }
        await signUp(name, email, password);
      }
      router.replace("/(tabs)/home");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      router.replace("/(tabs)/home");
    } finally {
      setLoading(false);
    }
  };

  const handleFacebook = async () => {
    setLoading(true);
    try {
      await signInWithFacebook();
      router.replace("/(tabs)/home");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#3B0764", "#1E1B4B", colors.background]}
        style={styles.gradient}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={[styles.logoRing, { borderColor: colors.primary }]}>
              <View style={[styles.logoInner, { backgroundColor: colors.primary }]}>
                <Text style={styles.logoText}>M</Text>
              </View>
            </View>
            <Text style={[styles.appName, { color: colors.foreground }]}>Mogus AI</Text>
            <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
              Your all-in-one AI creative assistant
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabs}>
              {(["signin", "signup"] as Mode[]).map((m) => (
                <Pressable
                  key={m}
                  style={[
                    styles.tab,
                    mode === m && [styles.tabActive, { backgroundColor: colors.primary }],
                  ]}
                  onPress={() => { setMode(m); setError(""); }}
                >
                  <Text
                    style={[
                      styles.tabText,
                      { color: mode === m ? "#fff" : colors.mutedForeground },
                    ]}
                  >
                    {m === "signin" ? "Sign In" : "Sign Up"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {mode === "signup" && (
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
                placeholder="Your name"
                placeholderTextColor={colors.mutedForeground}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            )}
            <TextInput
              style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Email address"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={[styles.input, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error ? (
              <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
            ) : null}

            <Pressable
              style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>{mode === "signin" ? "Sign In" : "Create Account"}</Text>
              )}
            </Pressable>

            <View style={styles.divider}>
              <View style={[styles.divLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.divText, { color: colors.mutedForeground }]}>or</Text>
              <View style={[styles.divLine, { backgroundColor: colors.border }]} />
            </View>

            <Pressable
              style={[styles.socialBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={handleGoogle}
              disabled={loading}
            >
              <Feather name="globe" size={18} color="#4285F4" />
              <Text style={[styles.socialText, { color: colors.foreground }]}>Continue with Google</Text>
            </Pressable>

            <Pressable
              style={[styles.socialBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={handleFacebook}
              disabled={loading}
            >
              <Feather name="facebook" size={18} color="#1877F2" />
              <Text style={[styles.socialText, { color: colors.foreground }]}>Continue with Facebook</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  gradient: { ...StyleSheet.absoluteFillObject, height: "50%" },
  scroll: { paddingHorizontal: 24 },
  hero: { alignItems: "center", marginBottom: 32 },
  logoRing: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoInner: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { color: "#fff", fontSize: 32, fontFamily: "Inter_700Bold" },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", marginBottom: 6 },
  tagline: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  card: { gap: 12 },
  tabs: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 4,
    marginBottom: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabActive: {},
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: {
    height: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    borderWidth: 1,
  },
  error: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  submitBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  divLine: { flex: 1, height: 1 },
  divText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
  },
  socialText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
