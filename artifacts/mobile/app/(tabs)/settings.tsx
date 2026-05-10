import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EditProfileModal } from "@/components/EditProfileModal";
import { useAuth } from "@/context/AuthContext";
import { usePermissions, type PermissionStatus } from "@/context/PermissionsContext";
import { useVoice } from "@/context/VoiceContext";

function Row({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function PermRow({
  icon, label, desc, status, onRequest, onOpenSettings,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  desc: string;
  status: PermissionStatus;
  onRequest: () => Promise<void>;
  onOpenSettings: () => void;
}) {
  const granted = status === "granted";
  const denied = status === "denied";

  const handlePress = async () => {
    if (denied) {
      Alert.alert(
        "Permission Denied",
        `To grant ${label} access, please open your device Settings and enable it for Mogus AI.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ]
      );
    } else if (!granted) {
      await onRequest();
    }
  };

  return (
    <View style={[styles.card, granted && styles.cardGranted]}>
      <View style={[styles.iconWrap, { backgroundColor: granted ? "rgba(34,197,94,0.14)" : "rgba(124,58,237,0.14)" }]}>
        <Feather name={icon} size={17} color={granted ? "#22C55E" : "#7C3AED"} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardLabel}>{label}</Text>
        <Text style={styles.cardDesc}>{desc}</Text>
      </View>
      <Pressable
        style={[styles.permBtn, {
          backgroundColor: granted ? "rgba(34,197,94,0.14)" : denied ? "rgba(239,68,68,0.14)" : "rgba(124,58,237,0.14)",
        }]}
        onPress={handlePress}
      >
        <Feather name={granted ? "check" : denied ? "settings" : "plus"} size={12}
          color={granted ? "#22C55E" : denied ? "#EF4444" : "#7C3AED"} />
        <Text style={[styles.permBtnText, { color: granted ? "#22C55E" : denied ? "#EF4444" : "#7C3AED" }]}>
          {granted ? "On" : denied ? "Settings" : "Allow"}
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
    features: ["ChatGPT + Claude + Replit AI", "50 messages/day", "Basic voice input", "Daily news feed"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "/month",
    features: ["All 8 AI models", "Unlimited messages", "Full voice control", "Online uploads storage", "Priority speed"],
    highlight: true,
  },
  {
    id: "creator",
    name: "Creator",
    price: "$19.99",
    period: "/month",
    features: ["Everything in Pro", "Script templates library", "Video generation tools", "Early model access", "Creator badge"],
  },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { isVoiceControlEnabled, isListeningForWakeWord, toggleVoiceControl } = useVoice();
  const { permissions, grantedCount, requestMicrophone, requestCamera, requestLocation, requestNotifications } = usePermissions();
  const [editVisible, setEditVisible] = useState(false);
  const [currentPlan] = useState("free");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => { await signOut(); router.replace("/auth"); } },
    ]);
  };

  const handleSubscribe = (plan: typeof PLANS[number]) => {
    if (plan.id === "free") return;
    Alert.alert(`${plan.name} Plan — ${plan.price}${plan.period}`, `Features:\n${plan.features.map((f) => `• ${f}`).join("\n")}\n\nPayment integration coming soon. Contact support@mogusai.com to upgrade.`, [
      { text: "OK" },
    ]);
  };

  return (
    <>
      <EditProfileModal visible={editVisible} onClose={() => setEditVisible(false)} />

      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 60, paddingBottom: bottomPad + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.name ?? "U").charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name ?? "User"}</Text>
            <Text style={styles.profileEmail}>{user?.email ?? ""}</Text>
            <View style={styles.planBadge}>
              <Text style={styles.planBadgeText}>
                {currentPlan === "pro" ? "⚡ Pro" : currentPlan === "creator" ? "🎬 Creator" : "Free Plan"}
              </Text>
            </View>
          </View>
          <Pressable style={styles.editBtn} onPress={() => setEditVisible(true)}>
            <Feather name="edit-2" size={16} color="#7C3AED" />
          </Pressable>
        </View>

        {/* Subscription */}
        <Row label="SUBSCRIPTION" />
        {PLANS.map((plan) => (
          <Pressable
            key={plan.id}
            style={[styles.planCard, plan.highlight && styles.planHighlight, plan.id === currentPlan && styles.planCurrent]}
            onPress={() => handleSubscribe(plan)}
          >
            {plan.highlight && (
              <View style={styles.recommendedTag}><Text style={styles.recommendedTagText}>RECOMMENDED</Text></View>
            )}
            <View style={styles.planRow}>
              <View>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planFeature}>{plan.features[0]}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.planPrice}>{plan.price}</Text>
                <Text style={styles.planPeriod}>{plan.period}</Text>
              </View>
            </View>
            {plan.id === currentPlan && (
              <View style={styles.currentRow}>
                <Feather name="check-circle" size={12} color="#22C55E" />
                <Text style={styles.currentText}>Your current plan</Text>
              </View>
            )}
          </Pressable>
        ))}

        {/* Device Permissions */}
        <Row label="DEVICE PERMISSIONS" />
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
            <Text style={styles.grantAllText}>Grant All Permissions ({grantedCount}/4 enabled)</Text>
          </Pressable>
        )}
        <PermRow icon="mic" label="Microphone" desc="Voice input & wake word detection"
          status={permissions.microphone} onRequest={requestMicrophone} onOpenSettings={Linking.openSettings} />
        <PermRow icon="camera" label="Camera" desc="Verify camera access (not managed continuously)"
          status={permissions.camera} onRequest={requestCamera} onOpenSettings={Linking.openSettings} />
        <PermRow icon="map-pin" label="Location" desc="Location-aware AI responses"
          status={permissions.location} onRequest={requestLocation} onOpenSettings={Linking.openSettings} />
        <PermRow icon="bell" label="Notifications" desc="Daily news & AI updates"
          status={permissions.notifications} onRequest={requestNotifications} onOpenSettings={Linking.openSettings} />

        {/* Voice Control */}
        <Row label="VOICE CONTROL" />
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: isVoiceControlEnabled ? "rgba(124,58,237,0.18)" : "rgba(255,255,255,0.06)" }]}>
            <Feather name="mic" size={17} color={isVoiceControlEnabled ? "#7C3AED" : "rgba(255,255,255,0.4)"} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Full Voice Control</Text>
            <Text style={styles.cardDesc}>
              {isVoiceControlEnabled
                ? isListeningForWakeWord ? '🟢 Listening for "Hi Mogus"' : 'Voice control active'
                : 'Say "Hi Mogus" to activate hands-free mode'}
            </Text>
          </View>
          <Switch value={isVoiceControlEnabled} onValueChange={toggleVoiceControl}
            trackColor={{ false: "rgba(255,255,255,0.08)", true: "#7C3AED" }} thumbColor="#FFFFFF" />
        </View>
        {isVoiceControlEnabled && (
          <View style={styles.infoBox}>
            <Feather name="volume-2" size={13} color="#7C3AED" />
            <Text style={styles.infoText}>
              Say <Text style={{ color: "#7C3AED" }}>"Hi Mogus"</Text> or <Text style={{ color: "#7C3AED" }}>"Mogus AI"</Text> to activate. Voice auto-pauses during phone calls for privacy.
            </Text>
          </View>
        )}

        {/* Online Storage */}
        <Row label="ONLINE STORAGE" />
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: "rgba(34,197,94,0.12)" }]}>
            <Feather name="cloud" size={17} color="#22C55E" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Upload Your Work</Text>
            <Text style={styles.cardDesc}>Save AI-generated images, scripts & videos to the cloud</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
            <Text style={styles.badgeText}>Pro</Text>
          </View>
        </View>
        <Pressable
          style={styles.uploadBtn}
          onPress={() => Alert.alert("Online Storage", "Upgrade to Pro to unlock unlimited cloud storage for your AI-generated content.")}
        >
          <Feather name="upload" size={15} color="#22C55E" />
          <Text style={styles.uploadBtnText}>Upload Photos & Work</Text>
        </Pressable>

        {/* App Info */}
        <Row label="APP" />
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
            <Feather name="lock" size={17} color="rgba(255,255,255,0.45)" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Data Privacy</Text>
            <Text style={styles.cardDesc}>Conversations stored locally · No data sold</Text>
          </View>
        </View>
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
            <Feather name="user" size={17} color="rgba(255,255,255,0.45)" />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardLabel}>Account Type</Text>
            <Text style={styles.cardDesc}>{user?.provider === "google" ? "Google Account" : user?.provider === "facebook" ? "Facebook Account" : "Email Account"}</Text>
          </View>
        </View>

        {/* Sign Out */}
        <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
          <Feather name="log-out" size={17} color="#EF4444" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>

        <Text style={styles.version}>Mogus AI v1.0.0 · Built for creators</Text>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 10 },
  sectionLabel: {
    color: "rgba(255,255,255,0.28)",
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
    marginBottom: 4,
  },
  avatar: { width: 54, height: 54, borderRadius: 15, backgroundColor: "#7C3AED", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFF", fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 2 },
  profileName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  profileEmail: { color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "Inter_400Regular" },
  planBadge: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.08)", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
  planBadgeText: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontFamily: "Inter_500Medium" },
  editBtn: { padding: 10, backgroundColor: "rgba(124,58,237,0.15)", borderRadius: 12 },

  planCard: { backgroundColor: "#111111", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", padding: 16, gap: 6, overflow: "hidden" },
  planHighlight: { borderColor: "#7C3AED" },
  planCurrent: { borderColor: "#22C55E" },
  recommendedTag: { position: "absolute", top: 0, right: 0, backgroundColor: "#7C3AED", paddingHorizontal: 10, paddingVertical: 4, borderBottomLeftRadius: 10 },
  recommendedTagText: { color: "#FFF", fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  planRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  planFeature: { color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  planPrice: { color: "#FFFFFF", fontSize: 20, fontFamily: "Inter_700Bold" },
  planPeriod: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Inter_400Regular" },
  currentRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  currentText: { color: "#22C55E", fontSize: 12, fontFamily: "Inter_500Medium" },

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

  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: "#111111", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.07)" },
  cardGranted: { borderColor: "rgba(34,197,94,0.2)" },
  iconWrap: { width: 40, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  cardBody: { flex: 1 },
  cardLabel: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_500Medium" },
  cardDesc: { color: "rgba(255,255,255,0.38)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 15 },
  permBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, flexShrink: 0 },
  permBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_500Medium" },
  infoBox: { flexDirection: "row", gap: 8, padding: 12, backgroundColor: "rgba(124,58,237,0.1)", borderRadius: 12, borderWidth: 1, borderColor: "rgba(124,58,237,0.2)" },
  infoText: { flex: 1, color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: "rgba(34,197,94,0.1)",
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.2)",
  },
  uploadBtnText: { color: "#22C55E", fontSize: 14, fontFamily: "Inter_600SemiBold" },

  signOutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, backgroundColor: "rgba(239,68,68,0.1)", borderWidth: 1, borderColor: "rgba(239,68,68,0.2)", marginTop: 8 },
  signOutText: { color: "#EF4444", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  version: { color: "rgba(255,255,255,0.18)", fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 4 },
});
