import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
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
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageBubble } from "@/components/MessageBubble";
import { ModelPicker } from "@/components/ModelPicker";
import { SessionTabs } from "@/components/SessionTabs";
import { VoiceButton } from "@/components/VoiceButton";
import { useAI } from "@/context/AIContext";
import { useVoice } from "@/context/VoiceContext";
import { useColors } from "@/hooks/useColors";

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
  const flatListRef = useRef<FlatList>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(text);
  };

  const handleVoiceStart = async () => {
    await startRecording();
  };

  const handleVoiceStop = async () => {
    const transcript = await stopRecording();
    if (transcript) setInput((prev) => prev + (prev ? " " : "") + transcript);
  };

  const messages = activeSession?.messages ?? [];
  const isEmpty = messages.length === 0;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.brandRow}>
            <View style={[styles.brandIcon, { backgroundColor: colors.primary }]}>
              <Text style={styles.brandIconText}>M</Text>
            </View>
            <Text style={[styles.brandName, { color: colors.foreground }]}>Mogus AI</Text>
          </View>
          <View style={styles.headerActions}>
            <ModelPicker selected={selectedModel} onSelect={setSelectedModel} />
            {messages.length > 0 && (
              <Pressable onPress={clearMessages} hitSlop={8}>
                <Feather name="trash-2" size={18} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      <SessionTabs
        sessions={sessions}
        activeId={activeSessionId}
        onSwitch={switchSession}
        onNew={() => createSession()}
        onDelete={deleteSession}
      />

      {isEmpty ? (
        <View style={styles.emptyState}>
          <LinearGradient
            colors={["transparent", `${colors.primary}15`, "transparent"]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}20` }]}>
            <Feather name="zap" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Hi, I'm Mogus AI</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
            Your all-in-one AI assistant for writing, coding, and creating.
          </Text>
          <View style={styles.suggestions}>
            {["Write a YouTube script", "Help me with coding", "Generate a business idea"].map((s) => (
              <Pressable
                key={s}
                style={[styles.suggestion, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setInput(s)}
              >
                <Text style={[styles.suggestionText, { color: colors.foreground }]}>{s}</Text>
                <Feather name="arrow-up-right" size={14} color={colors.mutedForeground} />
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
          contentContainerStyle={[
            styles.messageList,
            { paddingBottom: bottomPad + 16 },
          ]}
          inverted
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!!messages.length}
        />
      )}

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.surface,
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
        <TextInput
          style={[styles.textInput, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
          placeholder={`Message ${selectedModel.name}...`}
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={4000}
          onSubmitEditing={handleSend}
        />
        <Pressable
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() && !isStreaming ? colors.primary : colors.secondary },
          ]}
          onPress={handleSend}
          disabled={!input.trim() || isStreaming}
        >
          <Feather
            name={isStreaming ? "loader" : "send"}
            size={18}
            color={input.trim() && !isStreaming ? "#fff" : colors.mutedForeground}
          />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  brandIconText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  brandName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  suggestions: {
    width: "100%",
    gap: 8,
    marginTop: 8,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  messageList: {
    paddingTop: 12,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    maxHeight: 120,
    borderWidth: 1,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
