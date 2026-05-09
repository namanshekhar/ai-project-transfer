import { router } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ToolCard } from "@/components/ToolCard";
import { AI_MODELS, useAI } from "@/context/AIContext";
import { useColors } from "@/hooks/useColors";

export default function ToolsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setSelectedModel, createSession } = useAI();

  const builtIn = AI_MODELS.filter((m) => m.provider !== "external");
  const external = AI_MODELS.filter((m) => m.provider === "external");

  const handleBuiltIn = (modelId: string) => {
    const model = AI_MODELS.find((m) => m.id === modelId);
    if (model) {
      setSelectedModel(model);
      createSession(modelId);
      router.navigate("/(tabs)/home");
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>AI Tools</Text>
      <Text style={[styles.pageSubtitle, { color: colors.mutedForeground }]}>
        Built-in and external AI tools for creators
      </Text>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>BUILT-IN</Text>
      <View style={styles.grid}>
        {builtIn.map((model) => (
          <ToolCard
            key={model.id}
            model={model}
            onPress={() => handleBuiltIn(model.id)}
          />
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mutedForeground, marginTop: 24 }]}>EXTERNAL TOOLS</Text>
      <View style={styles.grid}>
        {external.map((model) => (
          <ToolCard key={model.id} model={model} />
        ))}
      </View>

      <View style={[styles.banner, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>🎬 Video Generation</Text>
        <Text style={[styles.bannerDesc, { color: colors.mutedForeground }]}>
          Use Kling AI or Grok for cutting-edge video generation. Tap their cards to open in browser.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 8 },
  pageTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 4 },
  pageSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 16 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  banner: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginTop: 16,
    gap: 6,
  },
  bannerTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  bannerDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});
