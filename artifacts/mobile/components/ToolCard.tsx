import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { openBrowserAsync } from "expo-web-browser";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { type AIModel } from "@/context/AIContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  model: AIModel;
  onPress?: () => void;
}

export function ToolCard({ model, onPress }: Props) {
  const colors = useColors();

  const handlePress = async () => {
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (model.provider === "external" && model.externalUrl) {
      await openBrowserAsync(model.externalUrl);
    } else {
      onPress?.();
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
      onPress={handlePress}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${model.color}18` }]}>
        <Feather name={model.icon as keyof typeof Feather.glyphMap} size={26} color={model.color} />
      </View>
      <Text style={[styles.name, { color: colors.foreground }]}>{model.name}</Text>
      <Text style={[styles.desc, { color: colors.mutedForeground }]} numberOfLines={2}>
        {model.description}
      </Text>
      <View style={styles.footer}>
        {model.provider === "external" ? (
          <View style={[styles.badge, { backgroundColor: colors.muted }]}>
            <Feather name="external-link" size={10} color={colors.mutedForeground} />
            <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>External</Text>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: `${model.color}20` }]}>
            <View style={[styles.liveDot, { backgroundColor: model.color }]} />
            <Text style={[styles.badgeText, { color: model.color }]}>Built-in</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 6,
    minHeight: 150,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  desc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  footer: {
    marginTop: 4,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
