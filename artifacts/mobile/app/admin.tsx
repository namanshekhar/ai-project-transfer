import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth, type UserRecord } from "@/context/AuthContext";
import { PLAN_PRICES, ADMIN_EMAIL } from "@/constants/admin";

const USERS_LIST_KEY = "@mogusai_users_list";

interface AdminStats {
  totalUsers: number;
  freeUsers: number;
  proUsers: number;
  creatorUsers: number;
  monthlyRevenue: number;
  totalRevenue: number;
  recentUsers: UserRecord[];
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
  delay,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  sub?: string;
  color: string;
  delay: number;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(300)} style={[styles.statCard, { borderColor: `${color}22` }]}>
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </Animated.View>
  );
}

function PlanBar({ label, count, total, color, price }: { label: string; count: number; total: number; color: string; price: number }) {
  const pct = total > 0 ? count / total : 0;
  return (
    <View style={styles.planBarRow}>
      <View style={styles.planBarMeta}>
        <View style={[styles.planDot, { backgroundColor: color }]} />
        <Text style={styles.planBarLabel}>{label}</Text>
        <Text style={styles.planBarCount}>{count}</Text>
      </View>
      <View style={styles.planBarTrack}>
        <View style={[styles.planBarFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.planBarRevenue, { color }]}>
        {price === 0 ? "Free" : `$${(count * price).toFixed(0)}/mo`}
      </Text>
    </View>
  );
}

export default function AdminPanel() {
  const insets = useSafeAreaInsets();
  const { user, signOut, isAdmin } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  // Guard — non-admins should never reach here
  useEffect(() => {
    if (!isAdmin) router.replace("/");
  }, [isAdmin]);

  const loadStats = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(USERS_LIST_KEY);
      const users: UserRecord[] = raw ? JSON.parse(raw) : [];

      const freeUsers = users.filter((u) => u.plan === "free" || !u.plan).length;
      const proUsers = users.filter((u) => u.plan === "pro").length;
      const creatorUsers = users.filter((u) => u.plan === "creator").length;
      const monthlyRevenue = proUsers * PLAN_PRICES.pro + creatorUsers * PLAN_PRICES.creator;
      // Approximate total revenue: assume avg 3 months per paying user
      const totalRevenue = monthlyRevenue * 3;
      const recentUsers = [...users].sort((a, b) => (b.joinedAt > a.joinedAt ? 1 : -1)).slice(0, 8);

      setStats({
        totalUsers: users.length,
        freeUsers,
        proUsers,
        creatorUsers,
        monthlyRevenue,
        totalRevenue,
        recentUsers,
      });
    } catch {
      setStats({
        totalUsers: 0,
        freeUsers: 0,
        proUsers: 0,
        creatorUsers: 0,
        monthlyRevenue: 0,
        totalRevenue: 0,
        recentUsers: [],
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Sign out of Admin Panel?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => { await signOut(); router.replace("/auth"); } },
    ]);
  };

  const handleGoToApp = () => router.replace("/(tabs)/home");

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch { return iso; }
  };

  const planIcon = (plan: string) => {
    if (plan === "pro") return "⚡";
    if (plan === "creator") return "🎬";
    return "·";
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 40 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStats(); }} tintColor="#7C3AED" />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.adminBadge}>
            <Feather name="shield" size={12} color="#7C3AED" />
            <Text style={styles.adminBadgeText}>ADMIN PANEL</Text>
          </View>
          <Text style={styles.headerTitle}>Mogus AI</Text>
          <Text style={styles.headerSub}>Dashboard · {ADMIN_EMAIL}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.headerBtn} onPress={handleGoToApp}>
            <Feather name="grid" size={17} color="rgba(255,255,255,0.6)" />
          </Pressable>
          <Pressable style={[styles.headerBtn, { backgroundColor: "rgba(239,68,68,0.12)" }]} onPress={handleSignOut}>
            <Feather name="log-out" size={17} color="#EF4444" />
          </Pressable>
        </View>
      </View>

      {/* Live status */}
      <View style={styles.liveRow}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>Live · Data updates every pull-to-refresh</Text>
      </View>

      {/* Stat cards */}
      <View style={styles.statsGrid}>
        <StatCard icon="users" label="Total Users" value={String(stats?.totalUsers ?? 0)} sub="All time" color="#7C3AED" delay={0} />
        <StatCard icon="dollar-sign" label="Monthly Revenue" value={`$${(stats?.monthlyRevenue ?? 0).toFixed(2)}`} sub="Recurring" color="#22C55E" delay={60} />
        <StatCard icon="trending-up" label="Pro Users" value={String(stats?.proUsers ?? 0)} sub="$9.99/mo each" color="#2563EB" delay={120} />
        <StatCard icon="star" label="Creator Users" value={String(stats?.creatorUsers ?? 0)} sub="$19.99/mo each" color="#F59E0B" delay={180} />
      </View>

      {/* Revenue overview */}
      <Animated.View entering={FadeInDown.delay(220).duration(300)} style={styles.revenueCard}>
        <View style={styles.sectionHeader}>
          <Feather name="bar-chart-2" size={15} color="#7C3AED" />
          <Text style={styles.sectionTitle}>Revenue Overview</Text>
        </View>

        <View style={styles.revenueNumbers}>
          <View style={styles.revenueBlock}>
            <Text style={styles.revenueBig}>${(stats?.monthlyRevenue ?? 0).toFixed(2)}</Text>
            <Text style={styles.revenueLabel}>Monthly Recurring</Text>
          </View>
          <View style={styles.revenueDivider} />
          <View style={styles.revenueBlock}>
            <Text style={styles.revenueBig}>${(stats?.totalRevenue ?? 0).toFixed(2)}</Text>
            <Text style={styles.revenueLabel}>Est. Total Revenue</Text>
          </View>
        </View>

        <View style={styles.stripeNotice}>
          <Feather name="info" size={13} color="#F59E0B" />
          <Text style={styles.stripeNoticeText}>
            Connect Stripe to track real payments. Revenue above reflects subscription counts × plan price.
          </Text>
        </View>
      </Animated.View>

      {/* Plan breakdown */}
      <Animated.View entering={FadeInDown.delay(280).duration(300)} style={styles.card}>
        <View style={styles.sectionHeader}>
          <Feather name="pie-chart" size={15} color="#7C3AED" />
          <Text style={styles.sectionTitle}>Plan Breakdown</Text>
        </View>
        <View style={styles.planBars}>
          <PlanBar label="Free" count={stats?.freeUsers ?? 0} total={stats?.totalUsers ?? 1} color="#64748B" price={0} />
          <PlanBar label="Pro" count={stats?.proUsers ?? 0} total={stats?.totalUsers ?? 1} color="#2563EB" price={PLAN_PRICES.pro} />
          <PlanBar label="Creator" count={stats?.creatorUsers ?? 0} total={stats?.totalUsers ?? 1} color="#F59E0B" price={PLAN_PRICES.creator} />
        </View>
      </Animated.View>

      {/* Recent Users */}
      <Animated.View entering={FadeInDown.delay(340).duration(300)} style={styles.card}>
        <View style={styles.sectionHeader}>
          <Feather name="user-check" size={15} color="#7C3AED" />
          <Text style={styles.sectionTitle}>Recent Users</Text>
          <Text style={styles.sectionCount}>{stats?.totalUsers ?? 0} total</Text>
        </View>

        {!stats || stats.recentUsers.length === 0 ? (
          <View style={styles.emptyUsers}>
            <Feather name="inbox" size={24} color="rgba(255,255,255,0.15)" />
            <Text style={styles.emptyUsersText}>No users yet. Share the app to start growing!</Text>
          </View>
        ) : (
          stats.recentUsers.map((u, idx) => (
            <View key={u.id} style={[styles.userRow, idx < stats.recentUsers.length - 1 && styles.userRowBorder]}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{(u.name ?? "U").charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{u.name}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{u.email}</Text>
              </View>
              <View style={styles.userRight}>
                <Text style={styles.userPlan}>
                  {planIcon(u.plan)} {u.plan.charAt(0).toUpperCase() + u.plan.slice(1)}
                </Text>
                <Text style={styles.userDate}>{formatDate(u.joinedAt)}</Text>
              </View>
            </View>
          ))
        )}
      </Animated.View>

      {/* Admin actions */}
      <Animated.View entering={FadeInDown.delay(400).duration(300)} style={styles.card}>
        <View style={styles.sectionHeader}>
          <Feather name="settings" size={15} color="#7C3AED" />
          <Text style={styles.sectionTitle}>Admin Settings</Text>
        </View>

        <Pressable style={styles.actionRow} onPress={handleGoToApp}>
          <View style={[styles.actionIcon, { backgroundColor: "rgba(124,58,237,0.14)" }]}>
            <Feather name="grid" size={16} color="#7C3AED" />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionLabel}>Open Main App</Text>
            <Text style={styles.actionDesc}>Switch to the regular user view</Text>
          </View>
          <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.2)" />
        </Pressable>

        <Pressable
          style={styles.actionRow}
          onPress={() => Alert.alert("Change Admin Email", `Edit ADMIN_EMAIL in constants/admin.ts to change your admin account. Current: ${ADMIN_EMAIL}`)}
        >
          <View style={[styles.actionIcon, { backgroundColor: "rgba(245,158,11,0.14)" }]}>
            <Feather name="mail" size={16} color="#F59E0B" />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionLabel}>Admin Email</Text>
            <Text style={styles.actionDesc} numberOfLines={1}>{ADMIN_EMAIL}</Text>
          </View>
          <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.2)" />
        </Pressable>

        <Pressable
          style={styles.actionRow}
          onPress={() => Alert.alert("Stripe Integration", "To accept real payments (Credit/Debit/Visa/Mastercard), add your Stripe secret key as a secret in the Replit Secrets panel, then wire it to the /api/payments endpoint. Contact support for setup assistance.")}
        >
          <View style={[styles.actionIcon, { backgroundColor: "rgba(34,197,94,0.14)" }]}>
            <Feather name="credit-card" size={16} color="#22C55E" />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionLabel}>Payment Setup</Text>
            <Text style={styles.actionDesc}>Stripe · Credit/Debit/Visa/Mastercard</Text>
          </View>
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>Setup</Text>
          </View>
        </Pressable>
      </Animated.View>

      <Text style={styles.footer}>
        Mogus AI Admin · Only accessible to {ADMIN_EMAIL}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 14 },

  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  adminBadge: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 },
  adminBadgeText: { color: "#7C3AED", fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1.2 },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: "Inter_700Bold" },
  headerSub: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 8 },
  headerBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.07)",
    alignItems: "center", justifyContent: "center",
  },

  liveRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: -4 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#22C55E" },
  liveText: { color: "rgba(255,255,255,0.3)", fontSize: 11, fontFamily: "Inter_400Regular" },

  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  statValue: { color: "#FFFFFF", fontSize: 24, fontFamily: "Inter_700Bold" },
  statLabel: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Inter_500Medium" },
  statSub: { color: "rgba(255,255,255,0.25)", fontSize: 10, fontFamily: "Inter_400Regular" },

  revenueCard: {
    backgroundColor: "#111111",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(34,197,94,0.2)",
    padding: 18,
    gap: 14,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { flex: 1, color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sectionCount: { color: "rgba(255,255,255,0.3)", fontSize: 12, fontFamily: "Inter_400Regular" },
  revenueNumbers: { flexDirection: "row", gap: 0 },
  revenueBlock: { flex: 1, alignItems: "center", gap: 3 },
  revenueDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: 4 },
  revenueBig: { color: "#22C55E", fontSize: 28, fontFamily: "Inter_700Bold" },
  revenueLabel: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_400Regular" },
  stripeNotice: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    backgroundColor: "rgba(245,158,11,0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.18)",
  },
  stripeNoticeText: { flex: 1, color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16 },

  card: {
    backgroundColor: "#111111",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 18,
    gap: 14,
  },

  planBars: { gap: 14 },
  planBarRow: { gap: 6 },
  planBarMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  planDot: { width: 8, height: 8, borderRadius: 4 },
  planBarLabel: { flex: 1, color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_500Medium" },
  planBarCount: { color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  planBarTrack: { height: 5, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" },
  planBarFill: { height: "100%", borderRadius: 3, minWidth: 4 },
  planBarRevenue: { fontSize: 11, fontFamily: "Inter_500Medium", alignSelf: "flex-end" },

  emptyUsers: { alignItems: "center", gap: 8, paddingVertical: 20 },
  emptyUsersText: { color: "rgba(255,255,255,0.3)", fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },

  userRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  userRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.06)" },
  userAvatar: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "rgba(124,58,237,0.25)",
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  userAvatarText: { color: "#7C3AED", fontSize: 14, fontFamily: "Inter_700Bold" },
  userInfo: { flex: 1 },
  userName: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  userEmail: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  userRight: { alignItems: "flex-end", gap: 2 },
  userPlan: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Inter_500Medium" },
  userDate: { color: "rgba(255,255,255,0.25)", fontSize: 10, fontFamily: "Inter_400Regular" },

  actionRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 4,
  },
  actionIcon: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  actionBody: { flex: 1 },
  actionLabel: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_500Medium" },
  actionDesc: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  comingSoonBadge: { backgroundColor: "rgba(34,197,94,0.14)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  comingSoonText: { color: "#22C55E", fontSize: 11, fontFamily: "Inter_500Medium" },

  footer: { color: "rgba(255,255,255,0.15)", fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 4 },
});
