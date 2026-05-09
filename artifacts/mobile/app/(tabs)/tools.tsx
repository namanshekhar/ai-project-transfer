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

function ModelCard({ model, onPress }: { model: AIModel; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}
      onPress={onPress}
    >
      <View style={[styles.cardIcon, { backgroundColor: `${model.color}18` }]}>
        <Feather name={model.icon as keyof typeof Feather.glyphMap} size={28} color={model.color} />
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardNameRow}>
          <Text style={styles.cardName}>{model.name}</Text>
          {model.badge && (
            <View style={[styles.badge, { backgroundColor: `${model.color}25` }]}>
              <Text style={[styles.badgeText, { color: model.color }]}>{model.badge}</Text>
            </View>
          )}
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: model.color }]} />
            <Text style={[styles.liveText, { color: model.color }]}>Built-in</Text>
          </View>
        </View>
        <Text style={styles.cardDesc}>{model.longDescription}</Text>
      </View>

      <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.25)" />
    </Pressable>
  );
}

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const { setSelectedModel, createSession } = useAI();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSelect = async (model: AIModel) => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedModel(model);
    createSession(model.id);
    router.navigate("/(tabs)/home");
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>AI Models</Text>
      <Text style={styles.pageSubtitle}>
        All models are built-in — chat directly inside Mogus AI, no browser needed
      </Text>

      <Text style={styles.sectionLabel}>CHATBOTS & ASSISTANTS</Text>

      {AI_MODELS.map((model) => (
        <ModelCard key={model.id} model={model} onPress={() => handleSelect(model)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 16, gap: 10 },
  pageTitle: { color: "#FFFFFF", fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 4 },
  pageSubtitle: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginBottom: 16,
  },
  sectionLabel: {
    color: "rgba(255,255,255,0.35)",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardBody: { flex: 1, gap: 4 },
  cardNameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cardName: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  liveText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  cardDesc: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
});
