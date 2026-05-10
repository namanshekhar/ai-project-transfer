import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useNews } from "@/context/NewsContext";

const CATEGORIES = ["All", "AI", "Technology", "Video", "Image", "Tools", "Business"];

const CAT_COLORS: Record<string, string> = {
  AI: "#7C3AED",
  Technology: "#2563EB",
  Video: "#DC2626",
  Image: "#059669",
  Tools: "#D97706",
  Business: "#6366F1",
};

export default function NewsScreen() {
  const insets = useSafeAreaInsets();
  const { news, date, loading, refreshing, lastFetched, error, refresh } = useNews();
  const [activeCategory, setActiveCategory] = useState("All");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const filtered = activeCategory === "All" ? news : news.filter((n) => n.category === activeCategory);
  const trending = news.filter((n) => n.trending);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 60, paddingBottom: bottomPad + 80 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#7C3AED" />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>AI News</Text>
          <Text style={styles.dateText}>
            {lastFetched ? `Auto-refreshes at midnight GMT` : "Fetching..."}
          </Text>
        </View>
        <Pressable style={styles.refreshBtn} onPress={refresh}>
          <Feather name="refresh-cw" size={16} color="rgba(255,255,255,0.5)" />
        </Pressable>
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catRow}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat}
            style={[
              styles.catPill,
              activeCategory === cat && { backgroundColor: CAT_COLORS[cat] ?? "#7C3AED", borderColor: "transparent" },
            ]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text style={[styles.catText, activeCategory === cat && { color: "#FFFFFF" }]}>{cat}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingWrap}>
          <View style={styles.loadingOrb}>
            <ActivityIndicator size="large" color="#7C3AED" />
          </View>
          <Text style={styles.loadingTitle}>Fetching today's AI news</Text>
          <Text style={styles.loadingDesc}>Powered by AI · Updates daily at midnight GMT</Text>
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <Feather name="wifi-off" size={28} color="#EF4444" />
          <Text style={styles.errorTitle}>Couldn't load news</Text>
          <Text style={styles.errorDesc}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={refresh}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Trending banner */}
          {activeCategory === "All" && trending.length > 0 && (
            <View style={styles.trendingSection}>
              <View style={styles.trendingHeader}>
                <Feather name="trending-up" size={14} color="#F59E0B" />
                <Text style={styles.trendingLabel}>TRENDING NOW</Text>
              </View>
              <View style={styles.trendingCard}>
                <View style={[styles.catDot, { backgroundColor: CAT_COLORS[trending[0].category] ?? "#7C3AED" }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.trendingTitle}>{trending[0].title}</Text>
                  <Text style={styles.trendingSummary} numberOfLines={2}>{trending[0].summary}</Text>
                </View>
              </View>
            </View>
          )}

          {/* News list */}
          {filtered.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Feather name="inbox" size={30} color="rgba(255,255,255,0.15)" />
              <Text style={styles.emptyText}>No news in this category</Text>
            </View>
          ) : (
            filtered.map((item, idx) => (
              <Animated.View key={idx} entering={FadeInDown.delay(idx * 50).duration(280)}>
                <View style={styles.newsCard}>
                  <View style={styles.cardMeta}>
                    <View style={[styles.catBadge, { backgroundColor: `${CAT_COLORS[item.category] ?? "#7C3AED"}22` }]}>
                      <Text style={[styles.catBadgeText, { color: CAT_COLORS[item.category] ?? "#7C3AED" }]}>
                        {item.category}
                      </Text>
                    </View>
                    {item.trending && (
                      <View style={styles.trendBadge}>
                        <Feather name="trending-up" size={10} color="#F59E0B" />
                        <Text style={styles.trendBadgeText}>Trending</Text>
                      </View>
                    )}
                    <Text style={styles.readTime}>{item.readTime}</Text>
                  </View>
                  <Text style={styles.newsTitle}>{item.title}</Text>
                  <Text style={styles.newsSummary}>{item.summary}</Text>
                </View>
              </Animated.View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 10 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  pageTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: "Inter_700Bold" },
  dateText: { color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  catScroll: { marginHorizontal: -16, marginBottom: 4 },
  catRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  catText: { color: "rgba(255,255,255,0.55)", fontSize: 13, fontFamily: "Inter_500Medium" },
  loadingWrap: { alignItems: "center", paddingVertical: 60, gap: 12 },
  loadingOrb: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "rgba(124,58,237,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  loadingTitle: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loadingDesc: { color: "rgba(255,255,255,0.35)", fontSize: 13, fontFamily: "Inter_400Regular" },
  errorWrap: { alignItems: "center", paddingVertical: 50, gap: 10 },
  errorTitle: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  errorDesc: { color: "rgba(255,255,255,0.45)", fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  retryBtn: {
    backgroundColor: "#7C3AED",
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  retryBtnText: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  trendingSection: { gap: 8, marginBottom: 4 },
  trendingHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  trendingLabel: { color: "#F59E0B", fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.8 },
  trendingCard: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    backgroundColor: "rgba(245,158,11,0.08)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.2)",
  },
  catDot: { width: 4, borderRadius: 2, alignSelf: "stretch", minHeight: 40 },
  trendingTitle: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  trendingSummary: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 3 },
  emptyWrap: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { color: "rgba(255,255,255,0.25)", fontSize: 14, fontFamily: "Inter_400Regular" },
  newsCard: {
    backgroundColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 16,
    gap: 8,
  },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  catBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  catBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(245,158,11,0.12)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  trendBadgeText: { color: "#F59E0B", fontSize: 10, fontFamily: "Inter_500Medium" },
  readTime: { color: "rgba(255,255,255,0.3)", fontSize: 11, fontFamily: "Inter_400Regular", marginLeft: "auto" },
  newsTitle: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 21 },
  newsSummary: { color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
});
