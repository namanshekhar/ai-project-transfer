import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageBubble } from "@/components/MessageBubble";
import { ModelPicker } from "@/components/ModelPicker";
import { SessionTabs } from "@/components/SessionTabs";
import { WakeWordBadge } from "@/components/WakeWordBadge";
import { WakeWordOverlay } from "@/components/WakeWordOverlay";
import { useAI } from "@/context/AIContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const SUGGESTIONS: Record<string, string[]> = {
  replit: [
    "Write a Python web scraper",
    "Debug this JavaScript code",
    "Build a REST API in Node.js",
  ],
  openai: [
    "Write a YouTube script for my channel",
    "Give me 10 viral content ideas",
    "Help me write a product description",
  ],
  anthropic: [
    "Analyze this business idea for me",
    "Help me write a compelling story",
    "Summarize and explain a complex topic",
  ],
};

function RecordingPulse({ colors }: { colors: ReturnType<typeof useColors> }) {
  const opacity = useSharedValue(1);
  React.useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.3, { duration: 500 }), withTiming(1, { duration: 500 })),
      -1,
      true
    );
  }, []);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[styles.recDot, { backgroundColor: colors.destructive }, animStyle]} />
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    sessions,
    activeSessionId,
    activeSession,
    selectedModel,
    isStreaming,
    createSession,
    switchSession,
    deleteSession,
    setSelectedModel,
    sendMessage,
    clearMessages,
  } = useAI();
  const { isRecording, startRecording, stopRecording } = useVoice();
  const [input, setInput] = useState("");
  const [showSessions, setShowSessions] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await sendMessage(text);
  };

  const handleMicPressIn = async () => {
    if (isStreaming || isTranscribing) return;
    await startRecording();
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleMicPressOut = async () => {
    if (!isRecording) return;
    setIsTranscribing(true);
    const transcript = await stopRecording();
    setIsTranscribing(false);
    if (transcript && transcript.trim()) {
      const finalText = (input ? input + " " + transcript : transcript).trim();
      setInput("");
      if (Platform.OS !== "web") {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await sendMessage(finalText);
    }
  };

  const messages = activeSession?.messages ?? [];
  const isEmpty = messages.length === 0;
  const isReplit = selectedModel.provider === "replit";
  const suggestions = SUGGESTIONS[selectedModel.provider] ?? SUGGESTIONS.openai;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <WakeWordOverlay onSendMessage={async (t) => { await sendMessage(t); }} />

      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={0}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
          <View style={styles.headerRow}>
            <Pressable
              style={[styles.sessionToggle, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={() => setShowSessions((v) => !v)}
            >
              <Feather name="layers" size={15} color={colors.mutedForeground} />
              <Text style={[styles.sessionCount, { color: colors.mutedForeground }]}>
                {sessions.length}
              </Text>
            </Pressable>

            <ModelPicker selected={selectedModel} onSelect={setSelectedModel} />

            <View style={styles.headerRight}>
              <WakeWordBadge />
              {messages.length > 0 && (
                <Pressable onPress={clearMessages} hitSlop={10}>
                  <Feather name="edit-2" size={16} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
          </View>

          {isReplit && (
            <View style={[styles.replitStrip, { backgroundColor: "#F2620710", borderColor: "#F2620728" }]}>
              <Feather name="code" size={11} color="#F26207" />
              <Text style={[styles.replitStripText, { color: "#F26207" }]}>
                Replit AI — Full coding mode active
              </Text>
              <View style={[styles.liveDot, { backgroundColor: "#F26207" }]} />
            </View>
          )}
        </View>

        {/* Session tabs (collapsible) */}
        {showSessions && (
          <SessionTabs
            sessions={sessions}
            activeId={activeSessionId}
            onSwitch={(id) => { switchSession(id); setShowSessions(false); }}
            onNew={() => { createSession(); setShowSessions(false); }}
            onDelete={deleteSession}
          />
        )}

        {/* Messages / Empty state */}
        {isEmpty ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyOrb, { backgroundColor: isReplit ? "#F2620715" : `${colors.primary}15` }]}>
              <Feather
                name={isReplit ? "code" : "zap"}
                size={36}
                color={isReplit ? "#F26207" : colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {isReplit ? "Replit AI" : selectedModel.name}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {isReplit
                ? "Write, debug & ship code in any language"
                : "Your all-in-one AI creative assistant"}
            </Text>
            <Text style={[styles.voiceHint, { color: colors.mutedForeground }]}>
              Type below or{" "}
              <Text style={{ color: colors.primary }}>hold the mic</Text>
              {" "}to speak — your voice auto-sends
            </Text>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setInput(s)}
                >
                  <Text style={[styles.chipText, { color: colors.foreground }]}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={[...messages].reverse()}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            contentContainerStyle={styles.list}
            inverted
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}

        {/* Input bar — mic is INSIDE the text input box */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom > 0 ? insets.bottom : 14,
            },
          ]}
        >
          {/* Recording status banner */}
          {(isRecording || isTranscribing) && (
            <View style={[styles.recBanner, { backgroundColor: `${colors.destructive}12`, borderColor: `${colors.destructive}30` }]}>
              <RecordingPulse colors={colors} />
              <Text style={[styles.recText, { color: colors.destructive }]}>
                {isTranscribing ? "Converting speech to text..." : "Listening... release to send"}
              </Text>
            </View>
          )}

          <View style={[
            styles.inputBox,
            {
              backgroundColor: colors.card,
              borderColor: isRecording
                ? colors.destructive
                : isReplit ? "#F2620735" : colors.border,
            },
          ]}>
            <TextInput
              ref={inputRef}
              style={[styles.textInput, { color: colors.foreground }]}
              placeholder={
                isRecording
                  ? "Listening to your voice..."
                  : isReplit
                  ? "Ask Replit AI..."
                  : "Message Mogus AI..."
              }
              placeholderTextColor={isRecording ? colors.destructive : colors.mutedForeground}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={4000}
              editable={!isRecording && !isTranscribing}
            />

            {/* Mic button — inside the box */}
            <Pressable
              onPressIn={handleMicPressIn}
              onPressOut={handleMicPressOut}
              disabled={isStreaming || isTranscribing}
              style={[
                styles.micBtn,
                {
                  backgroundColor: isRecording
                    ? colors.destructive
                    : `${colors.primary}15`,
                },
              ]}
            >
              {isTranscribing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Feather
                  name="mic"
                  size={17}
                  color={isRecording ? "#FFFFFF" : colors.primary}
                />
              )}
            </Pressable>

            {/* Send button — inside the box */}
            <Pressable
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    input.trim() && !isStreaming && !isRecording
                      ? isReplit ? "#F26207" : colors.primary
                      : "transparent",
                },
              ]}
              onPress={handleSend}
              disabled={!input.trim() || isStreaming || isRecording}
            >
              <Feather
                name={isStreaming ? "loader" : "arrow-up"}
                size={17}
                color={input.trim() && !isStreaming && !isRecording ? "#fff" : colors.mutedForeground}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    gap: 8,
  },
  sessionToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  sessionCount: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  replitStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  replitStripText: { flex: 1, fontSize: 11, fontFamily: "Inter_500Medium" },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyOrb: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  voiceHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 6,
  },
  chips: { width: "100%", gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  list: { paddingTop: 12, paddingBottom: 8 },
  inputBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  recBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  recDot: { width: 8, height: 8, borderRadius: 4 },
  recText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputBox: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 24,
    borderWidth: 1.5,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
    minHeight: 52,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    paddingVertical: 6,
    lineHeight: 21,
    alignSelf: "center",
  },
  micBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
    marginBottom: 2,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
    marginBottom: 2,
  },
});
