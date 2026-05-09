import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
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
import { useColors } from "@/hooks/useColors";

interface NewsItem {
  title: string;
  summary: string;
  category: string;
  readTime: string;
  trending: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  AI: "#7C3AED",
  Technology: "#2563EB",
  Video: "#DC2626",
  Image: "#059669",
  Tools: "#D97706",
  Business: "#6366F1",
};

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export default function NewsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchNews = useCallback(async () => {
    try {
      const { fetch: expoFetch } = await import("expo/fetch");
      const resp = await expoFetch(`${BASE_URL}/api/chat/news`);
      const data = (await resp.json()) as { news: NewsItem[]; date: string };
      setNews(data.news ?? []);
      setDate(data.date ?? "");
      setError("");
    } catch {
      setError("Failed to load news. Pull down to retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNews();
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>AI News</Text>
          {date ? (
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>{date}</Text>
          ) : null}
        </View>
        <Pressable
          style={[styles.refreshBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
          onPress={onRefresh}
        >
          <Feather name="refresh-cw" size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
            Fetching today's AI news...
          </Text>
        </View>
      ) : error ? (
        <View style={[styles.errorWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="wifi-off" size={24} color={colors.destructive} />
          <Text style={[styles.errorText, { color: colors.mutedForeground }]}>{error}</Text>
        </View>
      ) : (
        news.map((item, idx) => (
          <Animated.View
            key={idx}
            entering={FadeInDown.delay(idx * 60).duration(300)}
          >
            <View
              style={[styles.newsCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.catBadge,
                    { backgroundColor: `${CATEGORY_COLORS[item.category] ?? colors.primary}20` },
                  ]}
                >
                  <Text
                    style={[
                      styles.catText,
                      { color: CATEGORY_COLORS[item.category] ?? colors.primary },
                    ]}
                  >
                    {item.category}
                  </Text>
                </View>
                {item.trending && (
                  <View style={[styles.trendBadge, { backgroundColor: `${colors.warning}20` }]}>
                    <Feather name="trending-up" size={10} color={colors.warning} />
                    <Text style={[styles.trendText, { color: colors.warning }]}>Trending</Text>
                  </View>
                )}
                <Text style={[styles.readTime, { color: colors.mutedForeground }]}>
                  {item.readTime}
                </Text>
              </View>
              <Text style={[styles.newsTitle, { color: colors.foreground }]}>{item.title}</Text>
              <Text style={[styles.newsSummary, { color: colors.mutedForeground }]}>
                {item.summary}
              </Text>
            </View>
          </Animated.View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  pageTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },
  dateText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingWrap: { alignItems: "center", paddingVertical: 60, gap: 12 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  errorWrap: {
    alignItems: "center",
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  errorText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  newsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  catText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  trendText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  readTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginLeft: "auto",
  },
  newsTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 22,
  },
  newsSummary: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
});
