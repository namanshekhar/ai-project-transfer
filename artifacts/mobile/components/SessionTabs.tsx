import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { type Session, AI_MODELS } from "@/context/AIContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  sessions: Session[];
  activeId: string | null;
  onSwitch: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function SessionTabs({ sessions, activeId, onSwitch, onNew, onDelete }: Props) {
  const colors = useColors();

  const handleSwitch = async (id: string) => {
    if (Platform.OS !== "web") await Haptics.selectionAsync();
    onSwitch(id);
  };

  const handleNew = async () => {
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onNew();
  };

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {sessions.slice(0, 6).map((session) => {
          const model = AI_MODELS.find((m) => m.id === session.modelId);
          const isActive = session.id === activeId;
          return (
            <Pressable
              key={session.id}
              style={[
                styles.tab,
                {
                  backgroundColor: isActive ? colors.secondary : "transparent",
                  borderColor: isActive ? colors.border : "transparent",
                },
              ]}
              onPress={() => handleSwitch(session.id)}
            >
              <View style={[styles.tabDot, { backgroundColor: model?.color ?? colors.primary }]} />
              <Text
                style={[
                  styles.tabText,
                  { color: isActive ? colors.foreground : colors.mutedForeground },
                ]}
                numberOfLines={1}
              >
                {session.name}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  onDelete(session.id);
                }}
              >
                <Feather name="x" size={12} color={colors.mutedForeground} />
              </Pressable>
            </Pressable>
          );
        })}
        <Pressable style={[styles.newBtn, { borderColor: colors.border }]} onPress={handleNew}>
          <Feather name="plus" size={14} color={colors.mutedForeground} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
  },
  scroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    flexDirection: "row",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 140,
  },
  tabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  tabText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  newBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
});
