import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, usePathname } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutUp,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { label: "Chat", icon: "zap" as const, route: "/(tabs)/home" },
  { label: "AI Models", icon: "cpu" as const, route: "/(tabs)/tools" },
  { label: "News", icon: "rss" as const, route: "/(tabs)/news" },
  { label: "Settings", icon: "settings" as const, route: "/(tabs)/settings" },
];

export function FloatingNav() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const toggle = async () => {
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOpen((v) => !v);
  };

  const navigate = async (route: string) => {
    setOpen(false);
    if (Platform.OS !== "web") await Haptics.selectionAsync();
    router.navigate(route as any);
  };

  const topOffset = (Platform.OS === "web" ? 67 : insets.top) + 10;

  const currentRoute = NAV_ITEMS.find((item) =>
    pathname.includes(item.route.replace("/(tabs)/", ""))
  );

  return (
    <>
      {/* Backdrop */}
      {open && (
        <Animated.View
          entering={FadeIn.duration(120)}
          exiting={FadeOut.duration(120)}
          style={styles.backdrop}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        </Animated.View>
      )}

      {/* Floating trigger — top-left */}
      <Pressable
        onPress={toggle}
        style={[
          styles.trigger,
          {
            top: topOffset,
            backgroundColor: open ? "#7C3AED" : "#1C1C28",
            borderColor: open ? "#7C3AED" : "rgba(255,255,255,0.12)",
          },
        ]}
      >
        <Feather name={open ? "x" : "menu"} size={19} color="#FFFFFF" />
      </Pressable>

      {/* Dropdown popup — appears below trigger */}
      {open && (
        <Animated.View
          entering={SlideInUp.springify().damping(22).mass(0.7)}
          exiting={SlideOutUp.duration(140)}
          style={[styles.popup, { top: topOffset + 54 }]}
        >
          {/* User row */}
          <View style={styles.userRow}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                {(user?.name ?? "U").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>{user?.name ?? "User"}</Text>
              <Text style={styles.userPlan}>
                {user?.plan === "pro" ? "Pro Plan" : user?.plan === "creator" ? "Creator Plan" : "Free Plan"}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {NAV_ITEMS.map((item) => {
            const active = pathname.includes(item.route.replace("/(tabs)/", ""));
            return (
              <Pressable
                key={item.route}
                style={({ pressed }) => [
                  styles.navItem,
                  active && styles.navItemActive,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => navigate(item.route)}
              >
                <View style={[styles.navIcon, active && styles.navIconActive]}>
                  <Feather name={item.icon} size={16} color={active ? "#7C3AED" : "rgba(255,255,255,0.55)"} />
                </View>
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                  {item.label}
                </Text>
                {active && <View style={styles.activeDot} />}
              </Pressable>
            );
          })}
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 998,
  },
  trigger: {
    position: "absolute",
    left: 16,
    zIndex: 999,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  popup: {
    position: "absolute",
    left: 16,
    zIndex: 999,
    width: 230,
    backgroundColor: "#141420",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
  },
  userAvatar: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  userInfo: { flex: 1 },
  userName: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  userPlan: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_400Regular" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.07)" },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  navItemActive: { backgroundColor: "rgba(124,58,237,0.12)" },
  navIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  navIconActive: { backgroundColor: "rgba(124,58,237,0.2)" },
  navLabel: { flex: 1, color: "rgba(255,255,255,0.8)", fontSize: 14, fontFamily: "Inter_500Medium" },
  navLabelActive: { color: "#7C3AED", fontFamily: "Inter_600SemiBold" },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#7C3AED" },
});
