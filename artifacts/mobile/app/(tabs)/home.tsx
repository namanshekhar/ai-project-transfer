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
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageBubble } from "@/components/MessageBubble";
import { SessionTabs } from "@/components/SessionTabs";
import { WakeWordOverlay } from "@/components/WakeWordOverlay";
import { useAI, AI_MODELS } from "@/context/AIContext";
import { useVoice } from "@/context/VoiceContext";

interface Suggestion {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  prompt: string;
}

const MODEL_SUGGESTIONS: Record<string, Suggestion[]> = {
  "gpt-5.4": [
    { icon: "film", label: "Write a YouTube script", prompt: "Write a YouTube script for my channel about" },
    { icon: "edit-2", label: "Write or edit content", prompt: "Help me write and edit" },
    { icon: "search", label: "Look something up", prompt: "Can you explain" },
  ],
  "claude-sonnet-4-6": [
    { icon: "file-text", label: "Analyze a document", prompt: "Please analyze this:" },
    { icon: "edit-2", label: "Write or edit", prompt: "Help me write" },
    { icon: "search", label: "Research a topic", prompt: "Research and explain" },
  ],
  "gpt-5.3-codex": [
    { icon: "code", label: "Write code", prompt: "Write code for" },
    { icon: "tool", label: "Debug an issue", prompt: "Debug this code:" },
    { icon: "book", label: "Explain a concept", prompt: "Explain how" },
  ],
  gemini: [
    { icon: "image", label: "Describe an image idea", prompt: "Describe an image of" },
    { icon: "edit-2", label: "Write or edit", prompt: "Help me write" },
    { icon: "search", label: "Look something up", prompt: "What is" },
  ],
  perplexity: [
    { icon: "search", label: "Search the web", prompt: "Search and find information about" },
    { icon: "trending-up", label: "Latest news on", prompt: "What are the latest developments in" },
    { icon: "globe", label: "Fact-check something", prompt: "Is it true that" },
  ],
  emergent: [
    { icon: "cpu", label: "Plan a complex task", prompt: "Break down this complex task:" },
    { icon: "layers", label: "Build a system", prompt: "Design a system for" },
    { icon: "terminal", label: "Reason through a problem", prompt: "Help me think through" },
  ],
  kling: [
    { icon: "video", label: "Write a video script", prompt: "Write a cinematic script for" },
    { icon: "film", label: "Create a storyboard", prompt: "Create a storyboard for" },
    { icon: "camera", label: "Describe a scene", prompt: "Describe a video scene where" },
  ],
  grok: [
    { icon: "zap", label: "Hot take on a topic", prompt: "Give me your honest take on" },
    { icon: "trending-up", label: "What's trending", prompt: "What's happening right now with" },
    { icon: "edit-2", label: "Write something witty", prompt: "Write something witty about" },
  ],
};

const DEFAULT_SUGGESTIONS: Suggestion[] = [
  { icon: "image", label: "Create an image idea", prompt: "Describe and create an image of" },
  { icon: "edit-2", label: "Write or edit", prompt: "Help me write" },
  { icon: "search", label: "Look something up", prompt: "Tell me about" },
];

function RecordingDot({ color }: { color: string }) {
  const opacity = useSharedValue(1);
  React.useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.2, { duration: 500 }), withTiming(1, { duration: 500 })),
      -1,
      true
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.recDot, { backgroundColor: color }, style]} />;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { activeSession, selectedModel, setSelectedModel, isStreaming, sendMessage, sessions,
    activeSessionId, createSession, switchSession, deleteSession, clearMessages } = useAI();
  const { isRecording, startRecording, stopRecording } = useVoice();
  const [input, setInput] = useState("");
  const [showSessions, setShowSessions] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const messages = activeSession?.messages ?? [];
  const isEmpty = messages.length === 0;
  const suggestions = MODEL_SUGGESTIONS[selectedModel.id] ?? DEFAULT_SUGGESTIONS;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = insets.bottom > 0 ? insets.bottom : 16;

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(text);
  };

  const handleMicPressIn = async () => {
    if (isStreaming || isTranscribing) return;
    await startRecording();
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleMicPressOut = async () => {
    if (!isRecording) return;
    setIsTranscribing(true);
    const transcript = await stopRecording();
    setIsTranscribing(false);
    if (transcript?.trim()) {
      if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await sendMessage(transcript.trim());
    }
  };

  return (
    <View style={styles.root}>
      <WakeWordOverlay onSendMessage={sendMessage} />

      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={0}>
        {/* Minimal top bar */}
        <View style={[styles.topBar, { paddingTop: topPad + 6 }]}>
          <Pressable
            style={styles.sessionsBtn}
            onPress={() => setShowSessions((v) => !v)}
          >
            <Feather name="layers" size={16} color="rgba(255,255,255,0.4)" />
            <Text style={styles.sessionsBtnText}>{sessions.length}</Text>
          </Pressable>

          {/* Model pill */}
          <Pressable
            style={styles.modelPill}
            onPress={() => setShowModelPicker((v) => !v)}
          >
            <View style={[styles.modelDot, { backgroundColor: selectedModel.color }]} />
            <Text style={styles.modelName}>{selectedModel.name}</Text>
            <Feather name="chevron-down" size={13} color="rgba(255,255,255,0.5)" />
          </Pressable>

          {messages.length > 0 ? (
            <Pressable onPress={clearMessages} hitSlop={12}>
              <Feather name="edit-2" size={16} color="rgba(255,255,255,0.35)" />
            </Pressable>
          ) : (
            <View style={{ width: 24 }} />
          )}
        </View>

        {/* Model picker dropdown */}
        {showModelPicker && (
          <Animated.View
            entering={FadeIn.duration(150)}
            style={styles.modelPickerDropdown}
          >
            {AI_MODELS.map((m) => (
              <Pressable
                key={m.id}
                style={[
                  styles.modelPickerItem,
                  selectedModel.id === m.id && styles.modelPickerItemActive,
                ]}
                onPress={() => { setSelectedModel(m); setShowModelPicker(false); }}
              >
                <View style={[styles.modelPickerDot, { backgroundColor: m.color }]} />
                <View style={styles.modelPickerInfo}>
                  <Text style={styles.modelPickerName}>{m.name}</Text>
                  <Text style={styles.modelPickerDesc}>{m.description}</Text>
                </View>
                {selectedModel.id === m.id && (
                  <Feather name="check" size={14} color={m.color} />
                )}
              </Pressable>
            ))}
          </Animated.View>
        )}

        {/* Session tabs */}
        {showSessions && (
          <SessionTabs
            sessions={sessions}
            activeId={activeSessionId}
            onSwitch={(id) => { switchSession(id); setShowSessions(false); }}
            onNew={() => { createSession(); setShowSessions(false); }}
            onDelete={deleteSession}
          />
        )}

        {/* Messages or empty state */}
        {isEmpty ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{selectedModel.name}</Text>
            <Text style={styles.emptySubtitle}>{selectedModel.longDescription}</Text>

            <View style={styles.suggestions}>
              {suggestions.map((s) => (
                <Pressable
                  key={s.label}
                  style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.6 }]}
                  onPress={() => setInput(s.prompt + " ")}
                >
                  <View style={styles.suggestionIcon}>
                    <Feather name={s.icon} size={20} color="rgba(255,255,255,0.7)" />
                  </View>
                  <Text style={styles.suggestionLabel}>{s.label}</Text>
                  <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.25)" />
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
            contentContainerStyle={styles.messageList}
            inverted
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}

        {/* Recording indicator */}
        {(isRecording || isTranscribing) && (
          <View style={styles.recBanner}>
            {isRecording && <RecordingDot color="#EF4444" />}
            <Text style={styles.recText}>
              {isTranscribing ? "Transcribing..." : "Listening — release to send"}
            </Text>
          </View>
        )}

        {/* ChatGPT-style input bar */}
        <View style={[styles.inputArea, { paddingBottom: bottomPad + 58 }]}>
          <View style={[styles.inputPill, isRecording && styles.inputPillRecording]}>
            <Pressable style={styles.plusBtn} onPress={() => createSession()}>
              <Feather name="plus" size={20} color="rgba(255,255,255,0.6)" />
            </Pressable>

            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder={`Ask ${selectedModel.name}...`}
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={4000}
              editable={!isRecording && !isTranscribing}
              onSubmitEditing={handleSend}
            />

            {/* Mic — hold to talk */}
            <Pressable
              onPressIn={handleMicPressIn}
              onPressOut={handleMicPressOut}
              disabled={isStreaming || isTranscribing}
              style={[styles.micBtn, isRecording && styles.micBtnActive]}
            >
              {isTranscribing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Feather name="mic" size={18} color={isRecording ? "#FFFFFF" : "rgba(255,255,255,0.6)"} />
              )}
            </Pressable>

            {/* Send / voice wave */}
            {input.trim() ? (
              <Pressable
                style={styles.sendBtn}
                onPress={handleSend}
                disabled={isStreaming}
              >
                <Feather name="arrow-up" size={18} color="#FFFFFF" />
              </Pressable>
            ) : (
              <View style={styles.waveBtn}>
                <Feather name="activity" size={18} color="rgba(255,255,255,0.4)" />
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  flex: { flex: 1 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  sessionsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 8,
  },
  sessionsBtnText: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  modelPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  modelDot: { width: 7, height: 7, borderRadius: 4 },
  modelName: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },

  modelPickerDropdown: {
    marginHorizontal: 20,
    backgroundColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    overflow: "hidden",
    zIndex: 100,
  },
  modelPickerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  modelPickerItemActive: {
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  modelPickerDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  modelPickerInfo: { flex: 1 },
  modelPickerName: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  modelPickerDesc: { color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "Inter_400Regular" },

  emptyState: {
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 8,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  emptySubtitle: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 8,
  },
  suggestions: { gap: 2 },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },
  suggestionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.07)",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionLabel: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },

  messageList: { paddingTop: 16, paddingBottom: 8, paddingHorizontal: 4 },

  recBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.2)",
  },
  recDot: { width: 8, height: 8, borderRadius: 4 },
  recText: { color: "#EF4444", fontSize: 13, fontFamily: "Inter_500Medium" },

  inputArea: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  inputPill: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "#1A1A1A",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingLeft: 6,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 4,
  },
  inputPillRecording: {
    borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "#1A0A0A",
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignSelf: "flex-end",
  },
  textInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    paddingVertical: 8,
    paddingHorizontal: 6,
    lineHeight: 21,
    alignSelf: "center",
  },
  micBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignSelf: "flex-end",
  },
  micBtnActive: {
    backgroundColor: "#EF4444",
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
  },
  waveBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
  },
});
