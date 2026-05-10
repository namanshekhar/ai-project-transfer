import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AI_MODELS, type AIModel, useAI } from "@/context/AIContext";

const MODEL_CATEGORIES: { label: string; ids: string[]; icon: keyof typeof Feather.glyphMap; color: string }[] = [
  { label: "Script Writing", ids: ["gpt-5.4"], icon: "film", color: "#10A37F" },
  { label: "Image Generation", ids: ["gemini"], icon: "image", color: "#4285F4" },
  { label: "Video Generation", ids: ["kling", "grok"], icon: "video", color: "#DC2626" },
  { label: "Coding & Dev", ids: ["gpt-5.3-codex", "emergent"], icon: "code", color: "#7C3AED" },
  { label: "Search & Research", ids: ["perplexity"], icon: "search", color: "#1FB8CD" },
  { label: "All-Purpose AI", ids: ["claude-sonnet-4-6"], icon: "zap", color: "#CC785C" },
];

const USE_CASES: Record<string, string[]> = {
  "gpt-5.4": ["YouTube scripts", "Blog posts", "Social captions", "Story writing", "Email drafts"],
  "gemini": ["Image descriptions", "Visual ideas", "Creative prompts", "Multimodal tasks"],
  "kling": ["Cinematic scripts", "Shot lists", "Video storyboards", "Scene descriptions"],
  "grok": ["Trending topics", "Real-time AI news", "Witty commentary", "Honest takes"],
  "gpt-5.3-codex": ["Write code", "Debug errors", "Code review", "Explain concepts"],
  "emergent": ["System design", "Complex reasoning", "Step-by-step plans", "Autonomous tasks"],
  "perplexity": ["Web search", "Fact-checking", "Research summaries", "Source citations"],
  "claude-sonnet-4-6": ["Documents", "Analysis", "Writing", "Q&A", "Brainstorming", "Coding"],
};

function ModelCard({ model, onPress }: { model: AIModel; onPress: () => void }) {
  const useCases = USE_CASES[model.id] ?? [];
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}
      onPress={onPress}
    >
      <View style={styles.cardTop}>
        <View style={[styles.cardIcon, { backgroundColor: `${model.color}18` }]}>
          <Feather name={model.icon as keyof typeof Feather.glyphMap} size={26} color={model.color} />
        </View>
        <View style={styles.cardMeta}>
          <View style={styles.cardNameRow}>
            <Text style={styles.cardName}>{model.name}</Text>
            {model.badge && (
              <View style={[styles.badge, { backgroundColor: `${model.color}25` }]}>
                <Text style={[styles.badgeText, { color: model.color }]}>{model.badge}</Text>
              </View>
            )}
          </View>
          <Text style={styles.cardDesc}>{model.description}</Text>
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: model.color }]} />
            <Text style={[styles.liveText, { color: model.color }]}>Built-in · No browser needed</Text>
          </View>
        </View>
        <Feather name="arrow-right" size={16} color="rgba(255,255,255,0.2)" />
      </View>

      {useCases.length > 0 && (
        <View style={styles.useCaseRow}>
          {useCases.slice(0, 4).map((uc) => (
            <View key={uc} style={[styles.useCase, { backgroundColor: `${model.color}14` }]}>
              <Text style={[styles.useCaseText, { color: model.color }]}>{uc}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const { setSelectedModel, createSession } = useAI();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSelect = async (model: AIModel) => {
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedModel(model);
    createSession(model.id);
    router.navigate("/(tabs)/home");
  };

  const getModel = (id: string) => AI_MODELS.find((m) => m.id === id);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 60, paddingBottom: bottomPad + 80 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>AI Models</Text>
      <Text style={styles.pageSubtitle}>
        All 8 models are built-in — chat, write, generate, and research without opening a browser
      </Text>

      {MODEL_CATEGORIES.map((cat) => {
        const models = cat.ids.map(getModel).filter(Boolean) as AIModel[];
        if (!models.length) return null;
        return (
          <View key={cat.label}>
            <View style={styles.catHeader}>
              <View style={[styles.catIcon, { backgroundColor: `${cat.color}18` }]}>
                <Feather name={cat.icon} size={13} color={cat.color} />
              </View>
              <Text style={styles.catLabel}>{cat.label.toUpperCase()}</Text>
            </View>
            {models.map((model) => (
              <ModelCard key={model.id} model={model} onPress={() => handleSelect(model)} />
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 10 },
  pageTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 2 },
  pageSubtitle: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginBottom: 8,
  },
  catHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    marginBottom: 6,
  },
  catIcon: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  catLabel: {
    color: "rgba(255,255,255,0.3)",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    marginBottom: 8,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardMeta: { flex: 1, gap: 3 },
  cardNameRow: { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" },
  cardName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  cardDesc: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "Inter_400Regular" },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  liveText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  useCaseRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  useCase: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  useCaseText: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
