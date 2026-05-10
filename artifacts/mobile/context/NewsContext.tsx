import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export interface NewsItem {
  title: string;
  summary: string;
  category: string;
  readTime: string;
  trending: boolean;
}

interface NewsContextType {
  news: NewsItem[];
  date: string;
  loading: boolean;
  refreshing: boolean;
  lastFetched: string | null;
  error: string;
  refresh: () => Promise<void>;
}

const NewsContext = createContext<NewsContextType | null>(null);
const NEWS_CACHE_KEY = "@mogusai_news_cache";
const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

function getTodayGMT(): string {
  return new Date().toISOString().split("T")[0];
}

async function fetchFromApi(): Promise<{ news: NewsItem[]; date: string }> {
  const { fetch: expoFetch } = await import("expo/fetch");
  const resp = await expoFetch(`${BASE_URL}/api/chat/news`);
  const data = (await resp.json()) as { news: NewsItem[]; date: string };
  return { news: data.news ?? [], date: data.date ?? "" };
}

export function NewsProvider({ children }: { children: React.ReactNode }) {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastFetched, setLastFetched] = useState<string | null>(null);
  const [error, setError] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAndCache = useCallback(async (force = false) => {
    try {
      const todayGMT = getTodayGMT();
      const cached = await AsyncStorage.getItem(NEWS_CACHE_KEY);

      if (!force && cached) {
        const parsed = JSON.parse(cached) as { date: string; news: NewsItem[]; fetchedAt: string };
        if (parsed.fetchedAt >= todayGMT && parsed.news.length > 0) {
          setNews(parsed.news);
          setDate(parsed.date);
          setLastFetched(parsed.fetchedAt);
          setError("");
          setLoading(false);
          setRefreshing(false);
          scheduleNextRefresh();
          return;
        }
      }

      const result = await fetchFromApi();
      const cachePayload = { date: result.date, news: result.news, fetchedAt: todayGMT };
      await AsyncStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(cachePayload));
      setNews(result.news);
      setDate(result.date);
      setLastFetched(todayGMT);
      setError("");
    } catch {
      setError("Failed to load news. Pull down to retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const scheduleNextRefresh = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const now = new Date();
    const nextMidnightGMT = new Date();
    nextMidnightGMT.setUTCHours(24, 0, 0, 0);
    const msUntilMidnight = nextMidnightGMT.getTime() - now.getTime();
    timerRef.current = setTimeout(() => {
      loadAndCache(true);
    }, msUntilMidnight);
  }, [loadAndCache]);

  useEffect(() => {
    loadAndCache(false);
    scheduleNextRefresh();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadAndCache(true);
    scheduleNextRefresh();
  }, [loadAndCache, scheduleNextRefresh]);

  return (
    <NewsContext.Provider value={{ news, date, loading, refreshing, lastFetched, error, refresh }}>
      {children}
    </NewsContext.Provider>
  );
}

export function useNews() {
  const ctx = useContext(NewsContext);
  if (!ctx) throw new Error("useNews must be inside NewsProvider");
  return ctx;
}
