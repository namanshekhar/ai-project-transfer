import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { View, ActivityIndicator, StyleSheet, Text, Image } from "react-native";
import { useColors } from "@/hooks/useColors";
import { LinearGradient } from "expo-linear-gradient";

export default function Index() {
  const { user, isLoading } = useAuth();
  const colors = useColors();

  if (isLoading) {
    return (
      <LinearGradient
        colors={["#0A0A12", "#120820", "#0A0A12"]}
        style={styles.splash}
      >
        <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
          <Text style={styles.logoLetter}>M</Text>
        </View>
        <Text style={styles.appName}>Mogus AI</Text>
        <Text style={[styles.tagline, { color: "rgba(255,255,255,0.45)" }]}>
          Your all-in-one AI creative assistant
        </Text>
        <ActivityIndicator
          color={colors.primary}
          size="small"
          style={styles.spinner}
        />
      </LinearGradient>
    );
  }

  if (!user) {
    return <Redirect href="/auth" />;
  }

  return <Redirect href="/(tabs)/home" />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  logoLetter: {
    color: "#FFFFFF",
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    lineHeight: 50,
  },
  appName: {
    color: "#FFFFFF",
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  spinner: { marginTop: 24 },
});
