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
import { usePermissions, type PermissionStatus } from "@/context/PermissionsContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

type ColorsType = ReturnType<typeof useColors>;

function SectionLabel({ label, colors }: { label: string; colors: ColorsType }) {
  return (
    <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>{label}</Text>
  );
}

function PermissionRow({
  icon,
  label,
  description,
  status,
  onRequest,
  onOpenSettings,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description: string;
  status: PermissionStatus;
  onRequest: () => void;
  onOpenSettings: () => void;
  colors: ColorsType;
}) {
  const granted = status === "granted";
  const denied = status === "denied";

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: granted ? `${colors.success}40` : colors.border }]}>
      <View style={[styles.permIcon, { backgroundColor: granted ? `${colors.success}18` : `${colors.primary}15` }]}>
        <Feather name={icon} size={18} color={granted ? colors.success : colors.primary} />
      </View>
      <View style={styles.permInfo}>
        <Text style={[styles.permLabel, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.permDesc, { color: colors.mutedForeground }]}>{description}</Text>
      </View>
      <Pressable
        style={[
          styles.permBtn,
          {
            backgroundColor: granted
              ? `${colors.success}20`
              : denied
              ? `${colors.destructive}15`
              : `${colors.primary}20`,
          },
        ]}
        onPress={denied ? onOpenSettings : granted ? undefined : onRequest}
      >
        <Feather
          name={granted ? "check" : denied ? "settings" : "plus"}
          size={13}
          color={granted ? colors.success : denied ? colors.destructive : colors.primary}
        />
        <Text
          style={[
            styles.permBtnText,
            {
              color: granted ? colors.success : denied ? colors.destructive : colors.primary,
            },
          ]}
        >
          {granted ? "Granted" : denied ? "Open Settings" : "Allow"}
        </Text>
      </Pressable>
    </View>
  );
}

function SettingRow({
  icon,
  iconColor,
  label,
  description,
  right,
  onPress,
  colors,
}: {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  label: string;
  description?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  colors: ColorsType;
}) {
  return (
    <Pressable
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress && !right}
    >
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}15` }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: colors.foreground }]}>{label}</Text>
        {description && (
          <Text style={[styles.settingDesc, { color: colors.mutedForeground }]}>{description}</Text>
        )}
      </View>
      {right}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { isVoiceControlEnabled, isListeningForWakeWord, toggleVoiceControl } = useVoice();
  const {
    permissions,
    grantedCount,
    requestMicrophone,
    requestCamera,
    requestLocation,
    requestNotifications,
    requestAll,
    openSettings,
  } = usePermissions();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure?", [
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
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile card */}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{(user?.name ?? "U").charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.foreground }]}>{user?.name ?? "User"}</Text>
          <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{user?.email ?? ""}</Text>
          <View style={[styles.provBadge, { backgroundColor: `${colors.primary}20` }]}>
            <Text style={[styles.provText, { color: colors.primary }]}>
              {user?.provider === "google" ? "Google" : user?.provider === "facebook" ? "Facebook" : "Email"} Account
            </Text>
          </View>
        </View>
      </View>

      {/* Device Permissions */}
      <SectionLabel label="DEVICE PERMISSIONS" colors={colors} />

      {/* Master grant button */}
      {grantedCount < 4 && (
        <Pressable
          style={[styles.grantAllBtn, { backgroundColor: colors.primary }]}
          onPress={requestAll}
        >
          <Feather name="shield" size={16} color="#fff" />
          <Text style={styles.grantAllText}>
            Grant All Permissions ({grantedCount}/4 granted)
          </Text>
        </Pressable>
      )}

      <PermissionRow
        icon="mic"
        label="Microphone"
        description="Required for voice input and wake word detection"
        status={permissions.microphone}
        onRequest={requestMicrophone}
        onOpenSettings={openSettings}
        colors={colors}
      />
      <PermissionRow
        icon="camera"
        label="Camera"
        description="Allows Mogus AI to scan and analyze images"
        status={permissions.camera}
        onRequest={requestCamera}
        onOpenSettings={openSettings}
        colors={colors}
      />
      <PermissionRow
        icon="map-pin"
        label="Location"
        description="Provide location-aware answers and local results"
        status={permissions.location}
        onRequest={requestLocation}
        onOpenSettings={openSettings}
        colors={colors}
      />
      <PermissionRow
        icon="bell"
        label="Notifications"
        description="Receive daily AI news and conversation updates"
        status={permissions.notifications}
        onRequest={requestNotifications}
        onOpenSettings={openSettings}
        colors={colors}
      />

      {/* Voice & Wake Word */}
      <SectionLabel label="VOICE & WAKE WORD" colors={colors} />

      <SettingRow
        icon="mic"
        iconColor={isVoiceControlEnabled ? colors.primary : colors.mutedForeground}
        label='Full Voice Control'
        description={
          isVoiceControlEnabled
            ? isListeningForWakeWord
              ? '🟢 Listening for "Hi Mogus"...'
              : '⏸ Voice control is pausing'
            : 'Say "Hi Mogus" to activate Mogus AI hands-free'
        }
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
        <View style={[styles.infoBox, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}25` }]}>
          <Feather name="volume-2" size={14} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            Say <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>"Hi Mogus"</Text> at any time. Mogus AI will greet you and wait for your command. Voice control auto-pauses during phone calls.
          </Text>
        </View>
      )}

      <SettingRow
        icon="zap"
        iconColor={colors.accent}
        label="Wake Phrase"
        description='"Hi Mogus" or "Mogus AI"'
        colors={colors}
        right={
          <View style={[styles.badge, { backgroundColor: colors.muted }]}>
            <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>Default</Text>
          </View>
        }
      />

      <SettingRow
        icon="shield"
        iconColor={colors.success}
        label="Privacy During Calls"
        description="Voice AI automatically pauses during phone calls"
        colors={colors}
        right={
          <View style={[styles.badge, { backgroundColor: `${colors.success}18` }]}>
            <Text style={[styles.badgeText, { color: colors.success }]}>Always On</Text>
          </View>
        }
      />

      {/* App Settings */}
      <SectionLabel label="APP" colors={colors} />

      <SettingRow
        icon="refresh-cw"
        iconColor={colors.primary}
        label="Daily News Refresh"
        description="AI news feed refreshes at midnight GMT"
        colors={colors}
        right={
          <View style={[styles.badge, { backgroundColor: `${colors.success}18` }]}>
            <Text style={[styles.badgeText, { color: colors.success }]}>Active</Text>
          </View>
        }
      />

      <SettingRow
        icon="lock"
        iconColor={colors.warning}
        label="Data Privacy"
        description="All conversations stored locally on your device only"
        colors={colors}
      />

      {/* Account */}
      <SectionLabel label="ACCOUNT" colors={colors} />

      <Pressable
        style={[styles.signOutBtn, { backgroundColor: `${colors.destructive}12`, borderColor: `${colors.destructive}30` }]}
        onPress={handleSignOut}
      >
        <Feather name="log-out" size={17} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out</Text>
      </Pressable>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>Mogus AI v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 10 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 4,
  },
  avatar: { width: 54, height: 54, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  profileEmail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  provBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 3 },
  provText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginTop: 4,
    marginBottom: 2,
    marginLeft: 2,
  },
  grantAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginBottom: 2,
  },
  grantAllText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  permIcon: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  permInfo: { flex: 1 },
  permLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  permDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 15 },
  permBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    flexShrink: 0,
  },
  permBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  settingIcon: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  settingContent: { flex: 1 },
  settingLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  settingDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 15 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, flexShrink: 0 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  infoBox: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: -2,
  },
  infoText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  signOutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 6 },
});
