import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  onPress?: () => void;
}

export function WakeWordBadge({ onPress }: Props) {
  const colors = useColors();
  const { isVoiceControlEnabled, isListeningForWakeWord } = useVoice();
  const dotOpacity = useSharedValue(1);

  React.useEffect(() => {
    if (isListeningForWakeWord) {
      dotOpacity.value = withRepeat(
        withSequence(withTiming(0.2, { duration: 800 }), withTiming(1, { duration: 800 })),
        -1,
        true
      );
    } else {
      dotOpacity.value = withTiming(1);
    }
  }, [isListeningForWakeWord]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  if (!isVoiceControlEnabled) return null;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.badge,
        {
          backgroundColor: isListeningForWakeWord
            ? `${colors.primary}20`
            : `${colors.muted}`,
          borderColor: isListeningForWakeWord ? `${colors.primary}40` : colors.border,
        },
      ]}
    >
      <Animated.View style={[styles.dot, { backgroundColor: isListeningForWakeWord ? colors.primary : colors.mutedForeground }, dotStyle]} />
      <Text
        style={[
          styles.text,
          { color: isListeningForWakeWord ? colors.primary : colors.mutedForeground },
        ]}
      >
        {isListeningForWakeWord ? "Listening..." : "Voice Off"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
