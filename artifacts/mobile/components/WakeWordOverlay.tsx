import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  onSendMessage: (text: string) => void;
}

export function WakeWordOverlay({ onSendMessage }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { wakeWordDetected, dismissWakeWord, isRecording, startRecording, stopRecording } =
    useVoice();
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const scale = useSharedValue(1);
  const pulse1 = useSharedValue(1);
  const pulse2 = useSharedValue(1);
  const pulse3 = useSharedValue(1);

  useEffect(() => {
    if (wakeWordDetected) {
      scale.value = withSpring(1, { damping: 12 });
      pulse1.value = withRepeat(
        withSequence(withTiming(1.4, { duration: 900 }), withTiming(1, { duration: 900 })),
        -1,
        true
      );
      pulse2.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(1.6, { duration: 900 }),
          withTiming(1, { duration: 900 })
        ),
        -1,
        true
      );
      pulse3.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(1.8, { duration: 900 }),
          withTiming(1, { duration: 900 })
        ),
        -1,
        true
      );
      setTimeout(() => inputRef.current?.focus(), 400);
    }
  }, [wakeWordDetected]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: pulse1.value }],
    opacity: 2 - pulse1.value,
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: pulse2.value }],
    opacity: 1.5 - pulse2.value * 0.5,
  }));
  const ring3Style = useAnimatedStyle(() => ({
    transform: [{ scale: pulse3.value }],
    opacity: 1.2 - pulse3.value * 0.4,
  }));

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    dismissWakeWord();
    onSendMessage(text);
  };

  const handleVoicePress = async () => {
    if (!listening) {
      setListening(true);
      await startRecording();
    } else {
      setListening(false);
      const transcript = await stopRecording();
      if (transcript) setInput((p) => p + (p ? " " : "") + transcript);
    }
  };

  const handleDismiss = () => {
    setInput("");
    setListening(false);
    dismissWakeWord();
  };

  if (!wakeWordDetected) return null;

  const firstName = (user?.name ?? "there").split(" ")[0];

  return (
    <Animated.View
      entering={FadeIn.duration(250)}
      exiting={FadeOut.duration(200)}
      style={[StyleSheet.absoluteFill, styles.overlay]}
    >
      <BlurView intensity={90} tint="dark" style={StyleSheet.absoluteFill} />

      <View style={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 }]}>
        <Pressable style={styles.dismissArea} onPress={handleDismiss} />

        <View style={styles.orbContainer}>
          <Animated.View style={[styles.ring, styles.ring3, ring3Style, { borderColor: `${colors.primary}20` }]} />
          <Animated.View style={[styles.ring, styles.ring2, ring2Style, { borderColor: `${colors.primary}35` }]} />
          <Animated.View style={[styles.ring, styles.ring1, ring1Style, { borderColor: `${colors.primary}50` }]} />
          <View style={[styles.orb, { backgroundColor: colors.primary }]}>
            <Text style={styles.orbText}>M</Text>
          </View>
        </View>

        <Text style={[styles.greeting, { color: "#FFFFFF" }]}>
          Hello, {firstName}!
        </Text>
        <Text style={[styles.subtitle, { color: "rgba(255,255,255,0.65)" }]}>
          How can I help you today?
        </Text>

        <View style={[styles.inputCard, { backgroundColor: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.15)" }]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: "#FFFFFF" }]}
            placeholder="Ask me anything..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={2000}
            onSubmitEditing={handleSend}
          />
          <View style={styles.inputActions}>
            <Pressable
              style={[
                styles.micBtn,
                {
                  backgroundColor: listening
                    ? colors.destructive
                    : "rgba(255,255,255,0.12)",
                },
              ]}
              onPress={handleVoicePress}
            >
              <Feather name="mic" size={18} color={listening ? "#FFF" : "rgba(255,255,255,0.7)"} />
            </Pressable>
            <Pressable
              style={[
                styles.sendBtn,
                { backgroundColor: input.trim() ? colors.primary : "rgba(255,255,255,0.08)" },
              ]}
              onPress={handleSend}
              disabled={!input.trim()}
            >
              <Feather
                name="send"
                size={18}
                color={input.trim() ? "#FFF" : "rgba(255,255,255,0.3)"}
              />
            </Pressable>
          </View>
        </View>

        <Pressable style={styles.closeBtn} onPress={handleDismiss}>
          <Feather name="x" size={18} color="rgba(255,255,255,0.5)" />
          <Text style={styles.closeBtnText}>Dismiss</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 16,
  },
  dismissArea: {
    ...StyleSheet.absoluteFillObject,
  },
  orbContainer: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  ring: {
    position: "absolute",
    borderRadius: 999,
    borderWidth: 2,
  },
  ring1: { width: 100, height: 100 },
  ring2: { width: 130, height: 130 },
  ring3: { width: 160, height: 160 },
  orb: {
    width: 80,
    height: 80,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  orbText: {
    color: "#FFF",
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  greeting: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 8,
  },
  inputCard: {
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  input: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    minHeight: 44,
    maxHeight: 120,
    lineHeight: 22,
  },
  inputActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  micBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  closeBtnText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
