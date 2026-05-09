import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { openBrowserAsync } from "expo-web-browser";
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
import { useColors } from "@/hooks/useColors";

type ColorsType = ReturnType<typeof useColors>;

const OTHER_AI = [
  {
    id: "gemini",
    name: "Gemini",
    maker: "Google",
    description: "Google's most capable multimodal AI — generate images, analyze photos, and answer complex questions.",
    color: "#4285F4",
    icon: "image" as const,
    url: "https://gemini.google.com",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    maker: "Perplexity AI",
    description: "AI-powered search engine that answers with cited, real-time sources from the web.",
    color: "#20B2AA",
    icon: "search" as const,
    url: "https://perplexity.ai",
  },
  {
    id: "emergent",
    name: "Emergent AI",
    maker: "Emergent",
    description: "Next-generation AI platform focused on autonomous reasoning and multi-step task completion.",
    color: "#8B5CF6",
    icon: "terminal" as const,
    url: "https://emergent.sh",
  },
  {
    id: "kling",
    name: "Kling AI",
    maker: "Kuaishou",
    description: "State-of-the-art AI video generation — turn text and images into cinematic video clips.",
    color: "#EC4899",
    icon: "video" as const,
    url: "https://klingai.com",
  },
  {
    id: "grok",
    name: "Grok",
    maker: "xAI",
    description: "xAI's real-time AI assistant with internet access, wit, and deep X/Twitter integration.",
    color: "#F59E0B",
    icon: "zap" as const,
    url: "https://grok.x.ai",
  },
];

function BuiltInCard({
  model,
  onPress,
  colors,
}: {
  model: AIModel;
  onPress: () => void;
  colors: ColorsType;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.builtInCard,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[styles.builtInIcon, { backgroundColor: `${model.color}18` }]}>
        <Feather name={model.icon as keyof typeof Feather.glyphMap} size={28} color={model.color} />
      </View>
      <View style={styles.builtInInfo}>
        <View style={styles.builtInNameRow}>
          <Text style={[styles.builtInName, { color: colors.foreground }]}>{model.name}</Text>
          {model.badge && (
            <View style={[styles.builtInBadge, { backgroundColor: `${model.color}20` }]}>
              <Text style={[styles.builtInBadgeText, { color: model.color }]}>{model.badge}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.builtInDesc, { color: colors.mutedForeground }]}>{model.description}</Text>
        <View style={[styles.livePill, { backgroundColor: `${model.color}15` }]}>
          <View style={[styles.liveDot, { backgroundColor: model.color }]} />
          <Text style={[styles.liveText, { color: model.color }]}>Built-in · Chat now</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

function OtherAICard({
  ai,
  colors,
}: {
  ai: typeof OTHER_AI[number];
  colors: ColorsType;
}) {
  const handlePress = async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await openBrowserAsync(ai.url);
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.otherCard,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
      ]}
      onPress={handlePress}
    >
      <View style={[styles.otherIcon, { backgroundColor: `${ai.color}18` }]}>
        <Feather name={ai.icon} size={26} color={ai.color} />
      </View>
      <View style={styles.otherInfo}>
        <Text style={[styles.otherName, { color: colors.foreground }]}>{ai.name}</Text>
        <Text style={[styles.otherMaker, { color: ai.color }]}>{ai.maker}</Text>
        <Text style={[styles.otherDesc, { color: colors.mutedForeground }]}>{ai.description}</Text>
      </View>
      <View style={styles.otherAction}>
        <View style={[styles.openBtn, { backgroundColor: `${ai.color}15`, borderColor: `${ai.color}30` }]}>
          <Feather name="external-link" size={13} color={ai.color} />
          <Text style={[styles.openBtnText, { color: ai.color }]}>Open</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ToolsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setSelectedModel, createSession } = useAI();

  const builtIn = AI_MODELS.filter((m) => m.provider !== "external");

  const handleBuiltIn = async (model: AIModel) => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedModel(model);
    createSession(model.id);
    router.navigate("/(tabs)/home");
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>AI Models</Text>
      <Text style={[styles.pageSubtitle, { color: colors.mutedForeground }]}>
        Real AI chatbots and creative tools — all in one place
      </Text>

      {/* Built-in section */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>BUILT-IN CHATBOTS</Text>
      <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
        Powered by real AI — chat directly inside Mogus AI
      </Text>

      <View style={styles.builtInList}>
        {builtIn.map((model) => (
          <BuiltInCard
            key={model.id}
            model={model}
            onPress={() => handleBuiltIn(model)}
            colors={colors}
          />
        ))}
      </View>

      {/* Other AI section */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 28 }]}>
        OTHER AI
      </Text>
      <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
        Best-in-class AI tools — tap to open in browser
      </Text>

      <View style={styles.otherList}>
        {OTHER_AI.map((ai) => (
          <OtherAICard key={ai.id} ai={ai} colors={colors} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 10 },
  pageTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 3 },
  pageSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 8 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  sectionDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 6,
  },
  builtInList: { gap: 10 },
  builtInCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  builtInIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  builtInInfo: { flex: 1, gap: 4 },
  builtInNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  builtInName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  builtInBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  builtInBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  builtInDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  otherList: { gap: 10 },
  otherCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  otherIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  otherInfo: { flex: 1, gap: 2 },
  otherName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  otherMaker: { fontSize: 11, fontFamily: "Inter_500Medium" },
  otherDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 3 },
  otherAction: { flexShrink: 0, alignSelf: "center" },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  openBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
