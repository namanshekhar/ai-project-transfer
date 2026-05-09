import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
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

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function PermissionRow({
  icon,
  label,
  description,
  status,
  onRequest,
  onOpenSettings,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description: string;
  status: PermissionStatus;
  onRequest: () => void;
  onOpenSettings: () => void;
}) {
  const granted = status === "granted";
  const denied = status === "denied";

  return (
    <View style={[styles.card, granted && styles.cardGranted]}>
      <View style={[styles.iconWrap, { backgroundColor: granted ? "rgba(34,197,94,0.15)" : "rgba(124,58,237,0.15)" }]}>
        <Feather name={icon} size={18} color={granted ? "#22C55E" : "#7C3AED"} />
      </View>
      <View style={styles.permInfo}>
        <Text style={styles.permLabel}>{label}</Text>
        <Text style={styles.permDesc}>{description}</Text>
      </View>
      <Pressable
        style={[
          styles.permBtn,
          {
            backgroundColor: granted
              ? "rgba(34,197,94,0.15)"
              : denied
              ? "rgba(239,68,68,0.15)"
              : "rgba(124,58,237,0.15)",
          },
        ]}
        onPress={denied ? onOpenSettings : granted ? undefined : onRequest}
      >
        <Feather
          name={granted ? "check" : denied ? "settings" : "plus"}
          size={12}
          color={granted ? "#22C55E" : denied ? "#EF4444" : "#7C3AED"}
        />
        <Text style={[styles.permBtnText, { color: granted ? "#22C55E" : denied ? "#EF4444" : "#7C3AED" }]}>
          {granted ? "Granted" : denied ? "Settings" : "Allow"}
        </Text>
      </Pressable>
    </View>
  );
}

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["3 AI models", "50 messages/day", "Basic voice input"],
    color: "rgba(255,255,255,0.12)",
    textColor: "#FFFFFF",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "per month",
    features: ["All 8 AI models", "Unlimited messages", "Full voice control", "Priority response"],
    color: "#7C3AED",
    textColor: "#FFFFFF",
    recommended: true,
  },
  {
    id: "creator",
    name: "Creator",
    price: "$19.99",
    period: "per month",
    features: ["Everything in Pro", "Script templates", "Video AI tools", "Early access to new models"],
    color: "rgba(242,98,7,0.9)",
    textColor: "#FFFFFF",
  },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { isVoiceControlEnabled, isListeningForWakeWord, toggleVoiceControl } = useVoice();
  const { permissions, grantedCount, requestMicrophone, requestCamera, requestLocation, requestNotifications, openSettings } = usePermissions();
  const [currentPlan] = useState("free");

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
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 90 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.name ?? "U").charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name ?? "User"}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ""}</Text>
          <View style={styles.planBadge}>
            <Text style={styles.planBadgeText}>Free Plan</Text>
          </View>
        </View>
        <Pressable style={styles.editBtn}>
          <Feather name="edit-2" size={15} color="rgba(255,255,255,0.5)" />
        </Pressable>
      </View>

      {/* Subscription */}
      <SectionLabel label="SUBSCRIPTION" />

      {PLANS.map((plan) => (
        <Pressable
          key={plan.id}
          style={[
            styles.planCard,
            { borderColor: plan.id === currentPlan ? plan.color : "rgba(255,255,255,0.08)" },
            plan.recommended && styles.planCardRecommended,
          ]}
          onPress={() => {
            if (plan.id !== "free") {
              Alert.alert(`${plan.name} Plan`, `Subscribe for ${plan.price}/${plan.period}.\n\nFeatures:\n${plan.features.map((f) => `• ${f}`).join("\n")}`, [
                { text: "Cancel", style: "cancel" },
                { text: "Subscribe", onPress: () => {} },
              ]);
            }
          }}
        >
          {plan.recommended && (
            <View style={styles.recommendedBadge}>
              <Text style={styles.recommendedText}>RECOMMENDED</Text>
            </View>
          )}
          <View style={styles.planHeader}>
            <View>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.planFeatureList}>{plan.features[0]}</Text>
            </View>
            <View style={styles.planPriceWrap}>
              <Text style={styles.planPrice}>{plan.price}</Text>
              <Text style={styles.planPeriod}>/{plan.period}</Text>
            </View>
          </View>
          {plan.id === currentPlan && (
            <View style={styles.currentPlanRow}>
              <Feather name="check-circle" size={12} color="#22C55E" />
              <Text style={styles.currentPlanText}>Current plan</Text>
            </View>
          )}
        </Pressable>
      ))}

      {/* Device Permissions */}
      <SectionLabel label="DEVICE PERMISSIONS" />

      {grantedCount < 4 && (
        <Pressable
          style={styles.grantAllBtn}
          onPress={async () => {
            await requestMicrophone();
            await requestCamera();
            await requestLocation();
            await requestNotifications();
          }}
        >
          <Feather name="shield" size={15} color="#FFFFFF" />
          <Text style={styles.grantAllText}>Grant All Permissions ({grantedCount}/4)</Text>
        </Pressable>
      )}

      <PermissionRow icon="mic" label="Microphone" description="Voice input & wake word detection"
        status={permissions.microphone} onRequest={requestMicrophone} onOpenSettings={openSettings} />
      <PermissionRow icon="camera" label="Camera" description="Image analysis"
        status={permissions.camera} onRequest={requestCamera} onOpenSettings={openSettings} />
      <PermissionRow icon="map-pin" label="Location" description="Location-aware responses"
        status={permissions.location} onRequest={requestLocation} onOpenSettings={openSettings} />
      <PermissionRow icon="bell" label="Notifications" description="News & updates"
        status={permissions.notifications} onRequest={requestNotifications} onOpenSettings={openSettings} />

      {/* Voice & Wake Word */}
      <SectionLabel label="VOICE CONTROL" />

      <View style={styles.card}>
        <View style={[styles.iconWrap, { backgroundColor: isVoiceControlEnabled ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.07)" }]}>
          <Feather name="mic" size={18} color={isVoiceControlEnabled ? "#7C3AED" : "rgba(255,255,255,0.4)"} />
        </View>
        <View style={styles.permInfo}>
          <Text style={styles.permLabel}>Full Voice Control</Text>
          <Text style={styles.permDesc}>
            {isVoiceControlEnabled
              ? isListeningForWakeWord ? '🟢 Listening for "Hi Mogus"...' : 'Voice control active'
              : 'Say "Hi Mogus" to activate hands-free'}
          </Text>
        </View>
        <Switch
          value={isVoiceControlEnabled}
          onValueChange={toggleVoiceControl}
          trackColor={{ false: "rgba(255,255,255,0.1)", true: "#7C3AED" }}
          thumbColor="#FFFFFF"
        />
      </View>

      {isVoiceControlEnabled && (
        <View style={styles.infoBox}>
          <Feather name="info" size={13} color="#7C3AED" />
          <Text style={styles.infoText}>
            Say <Text style={{ color: "#7C3AED" }}>"Hi Mogus"</Text> at any time. Mogus AI will greet you and wait for your command.
          </Text>
        </View>
      )}

      {/* Account */}
      <SectionLabel label="ACCOUNT" />

      <View style={styles.card}>
        <View style={[styles.iconWrap, { backgroundColor: "rgba(255,255,255,0.07)" }]}>
          <Feather name="user" size={18} color="rgba(255,255,255,0.5)" />
        </View>
        <View style={styles.permInfo}>
          <Text style={styles.permLabel}>Account Type</Text>
          <Text style={styles.permDesc}>{user?.provider === "google" ? "Google Account" : user?.provider === "facebook" ? "Facebook Account" : "Email Account"}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={[styles.iconWrap, { backgroundColor: "rgba(255,255,255,0.07)" }]}>
          <Feather name="lock" size={18} color="rgba(255,255,255,0.5)" />
        </View>
        <View style={styles.permInfo}>
          <Text style={styles.permLabel}>Data Privacy</Text>
          <Text style={styles.permDesc}>Conversations stored locally on your device only</Text>
        </View>
      </View>

      <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
        <Feather name="log-out" size={17} color="#EF4444" />
        <Text style={styles.signOutText}>Sign Out</Text>
      </Pressable>

      <Text style={styles.version}>Mogus AI v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 10 },
  sectionLabel: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 2,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    backgroundColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: 8,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 15,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFF", fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  profileEmail: { color: "rgba(255,255,255,0.45)", fontSize: 12, fontFamily: "Inter_400Regular" },
  planBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
  },
  planBadgeText: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Inter_500Medium" },
  editBtn: { padding: 8 },

  planCard: {
    backgroundColor: "#111111",
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    gap: 8,
    overflow: "hidden",
  },
  planCardRecommended: {
    borderColor: "#7C3AED",
  },
  recommendedBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: "#7C3AED",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderBottomLeftRadius: 10,
  },
  recommendedText: { color: "#FFF", fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  planFeatureList: { color: "rgba(255,255,255,0.45)", fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  planPriceWrap: { alignItems: "flex-end" },
  planPrice: { color: "#FFFFFF", fontSize: 20, fontFamily: "Inter_700Bold" },
  planPeriod: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_400Regular" },
  currentPlanRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  currentPlanText: { color: "#22C55E", fontSize: 12, fontFamily: "Inter_500Medium" },

  grantAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: "#7C3AED",
    marginBottom: 2,
  },
  grantAllText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },

  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    backgroundColor: "#111111",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  cardGranted: { borderColor: "rgba(34,197,94,0.25)" },
  iconWrap: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  permInfo: { flex: 1 },
  permLabel: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_500Medium" },
  permDesc: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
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

  infoBox: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    backgroundColor: "rgba(124,58,237,0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(124,58,237,0.2)",
  },
  infoText: { flex: 1, color: "rgba(255,255,255,0.55)", fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
    marginTop: 8,
  },
  signOutText: { color: "#EF4444", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  version: { color: "rgba(255,255,255,0.2)", fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 4 },
});
