import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AI_MODELS, type AIModel } from "@/context/AIContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  selected: AIModel;
  onSelect: (model: AIModel) => void;
}

export function ModelPicker({ selected, onSelect }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const builtIn = AI_MODELS.filter((m) => m.provider !== "external");
  const external = AI_MODELS.filter((m) => m.provider === "external");

  const handleSelect = async (model: AIModel) => {
    if (Platform.OS !== "web") await Haptics.selectionAsync();
    onSelect(model);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        style={[
          styles.trigger,
          { backgroundColor: colors.secondary, borderColor: colors.border },
        ]}
        onPress={() => setOpen(true)}
      >
        <View style={[styles.dot, { backgroundColor: selected.color }]} />
        <Text style={[styles.triggerText, { color: colors.foreground }]}>
          {selected.name}
        </Text>
        {selected.badge && (
          <View style={[styles.miniTag, { backgroundColor: `${selected.color}25` }]}>
            <Text style={[styles.miniTagText, { color: selected.color }]}>
              {selected.badge}
            </Text>
          </View>
        )}
        <Feather name="chevron-down" size={14} color={colors.mutedForeground} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: insets.bottom + 24,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            Choose AI Model
          </Text>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            BUILT-IN
          </Text>
          {builtIn.map((model) => (
            <ModelRow
              key={model.id}
              model={model}
              selected={selected.id === model.id}
              onPress={() => handleSelect(model)}
            />
          ))}

          <Text
            style={[
              styles.sectionLabel,
              { color: colors.mutedForeground, marginTop: 8 },
            ]}
          >
            EXTERNAL
          </Text>
          {external.map((model) => (
            <ModelRow
              key={model.id}
              model={model}
              selected={selected.id === model.id}
              onPress={() => handleSelect(model)}
              isExternal
            />
          ))}
        </View>
      </Modal>
    </>
  );
}

function ModelRow({
  model,
  selected,
  onPress,
  isExternal,
}: {
  model: AIModel;
  selected: boolean;
  onPress: () => void;
  isExternal?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      style={[
        styles.modelRow,
        selected && { backgroundColor: colors.secondary },
      ]}
      onPress={onPress}
    >
      <View
        style={[styles.modelIcon, { backgroundColor: `${model.color}20` }]}
      >
        <Feather
          name={model.icon as keyof typeof Feather.glyphMap}
          size={18}
          color={model.color}
        />
      </View>
      <View style={styles.modelInfo}>
        <View style={styles.modelNameRow}>
          <Text style={[styles.modelName, { color: colors.foreground }]}>
            {model.name}
          </Text>
          {model.badge && (
            <View
              style={[
                styles.badge,
                { backgroundColor: `${model.color}20` },
              ]}
            >
              <Text style={[styles.badgeText, { color: model.color }]}>
                {model.badge}
              </Text>
            </View>
          )}
          {isExternal && (
            <View style={[styles.badge, { backgroundColor: colors.muted }]}>
              <Text
                style={[styles.badgeText, { color: colors.mutedForeground }]}
              >
                External
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.modelDesc, { color: colors.mutedForeground }]}>
          {model.description}
        </Text>
      </View>
      {selected && (
        <Feather name="check" size={16} color={colors.primary} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  triggerText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  miniTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniTagText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 8,
  },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  modelIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modelInfo: { flex: 1 },
  modelNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  modelName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modelDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontFamily: "Inter_500Medium" },
});
