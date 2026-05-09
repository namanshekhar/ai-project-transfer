import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageBubble } from "@/components/MessageBubble";
import { ModelPicker } from "@/components/ModelPicker";
import { SessionTabs } from "@/components/SessionTabs";
import { VoiceButton } from "@/components/VoiceButton";
import { WakeWordBadge } from "@/components/WakeWordBadge";
import { WakeWordOverlay } from "@/components/WakeWordOverlay";
import { useAI } from "@/context/AIContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

const SUGGESTIONS: Record<string, string[]> = {
  replit: [
    "Write a Python web scraper",
    "Debug this JavaScript code",
    "Build a REST API in Node.js",
  ],
  openai: [
    "Write a YouTube script for my channel",
    "Give me 10 content ideas",
    "Help me write a product description",
  ],
  anthropic: [
    "Analyze this idea for me",
    "Help me write a business plan",
    "Summarize a long document",
  ],
};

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
  const flatListRef = useRef<FlatList>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await sendMessage(text);
  };

  const handleVoiceStart = () => startRecording();
  const handleVoiceStop = async () => {
    const t = await stopRecording();
    if (t) setInput((p) => (p ? p + " " + t : t));
  };

  const messages = activeSession?.messages ?? [];
  const isEmpty = messages.length === 0;
  const isReplit = selectedModel.provider === "replit";
  const suggestions =
    SUGGESTIONS[selectedModel.provider] ?? SUGGESTIONS.openai;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Wake word overlay — covers full screen */}
      <WakeWordOverlay onSendMessage={async (t) => { await sendMessage(t); }} />

      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={0}>
        {/* ── Header ── */}
        <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
          <View style={styles.headerRow}>
            <Pressable
              style={[styles.sessionToggle, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={() => setShowSessions((v) => !v)}
            >
              <Feather name="layers" size={16} color={colors.mutedForeground} />
              <Text style={[styles.sessionCount, { color: colors.mutedForeground }]}>
                {sessions.length || "New"}
              </Text>
            </Pressable>

            <ModelPicker selected={selectedModel} onSelect={(m) => { setSelectedModel(m); }} />

            <View style={styles.headerRight}>
              <WakeWordBadge />
              {messages.length > 0 && (
                <Pressable onPress={clearMessages} hitSlop={8}>
                  <Feather name="edit-2" size={16} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
          </View>

          {isReplit && (
            <View style={[styles.replitStrip, { backgroundColor: "#F2620712", borderColor: "#F2620730" }]}>
              <Feather name="code" size={12} color="#F26207" />
              <Text style={styles.replitStripText}>Replit AI — Full coding mode active</Text>
              <View style={[styles.liveDot, { backgroundColor: "#F26207" }]} />
            </View>
          )}
        </View>

        {/* ── Session tabs (collapsible) ── */}
        {showSessions && (
          <SessionTabs
            sessions={sessions}
            activeId={activeSessionId}
            onSwitch={(id) => { switchSession(id); setShowSessions(false); }}
            onNew={() => { createSession(); setShowSessions(false); }}
            onDelete={deleteSession}
          />
        )}

        {/* ── Messages / Empty state ── */}
        {isEmpty ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyOrb, { backgroundColor: isReplit ? "#F2620718" : `${colors.primary}18` }]}>
              <Feather
                name={isReplit ? "code" : "zap"}
                size={34}
                color={isReplit ? "#F26207" : colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {isReplit ? "Replit AI" : "Mogus AI"}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {isReplit
                ? "Write, debug, and ship code in any language"
                : "Your all-in-one creative AI assistant"}
            </Text>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => setInput(s)}
                >
                  <Text style={[styles.chipText, { color: colors.foreground }]} numberOfLines={1}>{s}</Text>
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
            contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 12 }]}
            inverted
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}

        {/* ── Input bar ── */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom > 0 ? insets.bottom : 16,
            },
          ]}
        >
          <VoiceButton
            isRecording={isRecording}
            onPressIn={handleVoiceStart}
            onPressOut={handleVoiceStop}
            disabled={isStreaming}
          />
          <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: isReplit ? "#F2620740" : colors.border }]}>
            <TextInput
              style={[styles.textInput, { color: colors.foreground }]}
              placeholder={isReplit ? "Ask Replit AI to code something..." : "Message Mogus AI..."}
              placeholderTextColor={colors.mutedForeground}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={4000}
            />
            <Pressable
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    input.trim() && !isStreaming
                      ? isReplit ? "#F26207" : colors.primary
                      : "transparent",
                },
              ]}
              onPress={handleSend}
              disabled={!input.trim() || isStreaming}
            >
              <Feather
                name={isStreaming ? "loader" : "arrow-up"}
                size={18}
                color={input.trim() && !isStreaming ? "#fff" : colors.mutedForeground}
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
  replitStripText: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#F26207",
  },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyOrb: {
    width: 80,
    height: 80,
    borderRadius: 24,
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
    marginBottom: 8,
  },
  chips: { width: "100%", gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  chipText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  list: { paddingTop: 12 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 22,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    paddingVertical: 5,
    lineHeight: 21,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
    alignSelf: "flex-end",
    marginBottom: 1,
  },
});
