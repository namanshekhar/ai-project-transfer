import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

type ColorsType = ReturnType<typeof useColors>;

function SectionHeader({ label, colors }: { label: string; colors: ColorsType }) {
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>{label}</Text>
  );
}

function SettingRow({
  icon,
  iconColor,
  label,
  description,
  right,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  label: string;
  description?: string;
  right?: React.ReactNode;
  colors: ColorsType;
}) {
  return (
    <View style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: colors.foreground }]}>{label}</Text>
        {description && (
          <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>{description}</Text>
        )}
      </View>
      {right && <View style={styles.settingRight}>{right}</View>}
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { isVoiceControlEnabled, toggleVoiceControl } = useVoice();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/auth");
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Settings</Text>

      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>
            {(user?.name ?? "U").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.foreground }]}>
            {user?.name ?? "User"}
          </Text>
          <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>
            {user?.email ?? ""}
          </Text>
          <View style={[styles.providerBadge, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.providerText, { color: colors.mutedForeground }]}>
              {user?.provider === "google"
                ? "Google Account"
                : user?.provider === "facebook"
                ? "Facebook Account"
                : "Email Account"}
            </Text>
          </View>
        </View>
      </View>

      <SectionHeader label="AI & VOICE" colors={colors} />

      <SettingRow
        icon="mic"
        iconColor={colors.primary}
        label="Full Voice Control"
        description='Activate Mogus AI by saying "Hi Mogus"'
        colors={colors}
        right={
          <Switch
            value={isVoiceControlEnabled}
            onValueChange={toggleVoiceControl}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        }
      />

      {isVoiceControlEnabled && (
        <View
          style={[
            styles.infoBox,
            { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` },
          ]}
        >
          <Feather name="info" size={14} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            Say "Hi Mogus" to activate voice input. Voice control automatically pauses during calls to protect your privacy.
          </Text>
        </View>
      )}

      <SectionHeader label="PRIVACY" colors={colors} />

      <SettingRow
        icon="shield"
        iconColor={colors.success}
        label="Auto-pause on Calls"
        description="Voice AI pauses automatically during phone calls"
        colors={colors}
        right={
          <View style={[styles.enabledBadge, { backgroundColor: `${colors.success}20` }]}>
            <Text style={[styles.enabledText, { color: colors.success }]}>Always On</Text>
          </View>
        }
      />

      <SettingRow
        icon="lock"
        iconColor={colors.warning}
        label="Data Privacy"
        description="Conversations stored locally on your device"
        colors={colors}
      />

      <SectionHeader label="APP" colors={colors} />

      <SettingRow
        icon="zap"
        iconColor={colors.accent}
        label="Wake Word"
        description='"Hi Mogus" — customizable in future update'
        colors={colors}
        right={
          <View style={[styles.comingSoon, { backgroundColor: colors.muted }]}>
            <Text style={[styles.comingSoonText, { color: colors.mutedForeground }]}>Soon</Text>
          </View>
        }
      />

      <SettingRow
        icon="refresh-cw"
        iconColor={colors.primary}
        label="Daily News Refresh"
        description="Automatically refreshes at midnight GMT"
        colors={colors}
        right={
          <View style={[styles.enabledBadge, { backgroundColor: `${colors.success}20` }]}>
            <Text style={[styles.enabledText, { color: colors.success }]}>Active</Text>
          </View>
        }
      />

      <SectionHeader label="ACCOUNT" colors={colors} />

      <Pressable
        style={[
          styles.signOutBtn,
          {
            backgroundColor: `${colors.destructive}15`,
            borderColor: `${colors.destructive}30`,
          },
        ]}
        onPress={handleSignOut}
      >
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out</Text>
      </Pressable>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>Mogus AI v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 10 },
  pageTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 8 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 6,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 24, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  providerBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  providerText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 6,
    marginBottom: 2,
    marginLeft: 4,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  settingContent: { flex: 1 },
  settingLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  settingDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  settingRight: { flexShrink: 0 },
  infoBox: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: -2,
  },
  infoText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  enabledBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  enabledText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  comingSoon: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  comingSoonText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  signOutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  version: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 8,
  },
});
