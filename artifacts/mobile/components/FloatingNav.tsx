import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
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
  SlideInDown,
  SlideOutDown,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

interface NavItem {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Chat", icon: "zap", route: "/(tabs)/home" },
  { label: "AI Models", icon: "cpu", route: "/(tabs)/tools" },
  { label: "News", icon: "rss", route: "/(tabs)/news" },
  { label: "Settings", icon: "settings", route: "/(tabs)/settings" },
];

export function FloatingNav() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const toggleMenu = async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setOpen((v) => !v);
  };

  const navigate = async (route: string) => {
    setOpen(false);
    if (Platform.OS !== "web") {
      await Haptics.selectionAsync();
    }
    router.navigate(route as any);
  };

  const currentLabel =
    NAV_ITEMS.find((item) => pathname.includes(item.route.replace("/(tabs)/", "")))?.label ?? "Chat";

  const bottomOffset = insets.bottom > 0 ? insets.bottom + 8 : 20;

  return (
    <>
      {/* Backdrop */}
      {open && (
        <Animated.View
          entering={FadeIn.duration(150)}
          exiting={FadeOut.duration(150)}
          style={styles.backdrop}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        </Animated.View>
      )}

      {/* Popup menu */}
      {open && (
        <Animated.View
          entering={SlideInDown.springify().damping(20)}
          exiting={SlideOutDown.duration(150)}
          style={[
            styles.popup,
            {
              bottom: bottomOffset + 60,
              left: 16,
              backgroundColor: "#1A1A24",
              borderColor: "rgba(255,255,255,0.1)",
            },
          ]}
        >
          {/* User pill */}
          <View style={[styles.userRow, { borderBottomColor: "rgba(255,255,255,0.07)" }]}>
            <View style={[styles.userAvatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.userAvatarText}>
                {(user?.name ?? "U").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: "#FFFFFF" }]} numberOfLines={1}>
                {user?.name ?? "User"}
              </Text>
              <Text style={[styles.userEmail, { color: "rgba(255,255,255,0.45)" }]} numberOfLines={1}>
                {user?.email ?? ""}
              </Text>
            </View>
          </View>

          {/* Nav items */}
          {NAV_ITEMS.map((item) => {
            const active = pathname.includes(item.route.replace("/(tabs)/", ""));
            return (
              <Pressable
                key={item.route}
                style={({ pressed }) => [
                  styles.navItem,
                  active && { backgroundColor: `${colors.primary}18` },
                  pressed && { opacity: 0.75 },
                ]}
                onPress={() => navigate(item.route)}
              >
                <View
                  style={[
                    styles.navIconWrap,
                    { backgroundColor: active ? `${colors.primary}25` : "rgba(255,255,255,0.07)" },
                  ]}
                >
                  <Feather
                    name={item.icon}
                    size={17}
                    color={active ? colors.primary : "rgba(255,255,255,0.6)"}
                  />
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    { color: active ? colors.primary : "rgba(255,255,255,0.85)" },
                    active && { fontFamily: "Inter_600SemiBold" },
                  ]}
                >
                  {item.label}
                </Text>
                {active && (
                  <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
                )}
              </Pressable>
            );
          })}
        </Animated.View>
      )}

      {/* Floating trigger button */}
      <Pressable
        onPress={toggleMenu}
        style={[
          styles.trigger,
          {
            bottom: bottomOffset,
            backgroundColor: open ? colors.primary : "#1C1C28",
            borderColor: open ? colors.primary : "rgba(255,255,255,0.12)",
          },
        ]}
      >
        <Feather
          name={open ? "x" : "menu"}
          size={20}
          color={open ? "#FFFFFF" : "rgba(255,255,255,0.8)"}
        />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 998,
  },
  popup: {
    position: "absolute",
    zIndex: 999,
    width: 240,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderBottomWidth: 1,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  userAvatarText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  userInfo: { flex: 1 },
  userName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  userEmail: { fontSize: 11, fontFamily: "Inter_400Regular" },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  navIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  trigger: {
    position: "absolute",
    left: 16,
    zIndex: 997,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
