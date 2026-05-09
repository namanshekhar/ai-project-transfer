import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { type Message } from "@/context/AIContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  message: Message;
}

interface Segment {
  type: "text" | "code";
  content: string;
  language?: string;
}

function parseContent(content: string): Segment[] {
  const segments: Segment[] = [];
  const codeBlockRegex = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: content.slice(lastIndex, match.index) });
    }
    segments.push({
      type: "code",
      language: match[1] || "code",
      content: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    segments.push({ type: "text", content: content.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", content }];
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(code);
    if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={[styles.codeBlock, { backgroundColor: "#0D1117", borderColor: "#30363D" }]}>
      <View style={styles.codeHeader}>
        <View style={styles.codeDots}>
          <View style={[styles.codeDot, { backgroundColor: "#FF5F57" }]} />
          <View style={[styles.codeDot, { backgroundColor: "#FFBD2E" }]} />
          <View style={[styles.codeDot, { backgroundColor: "#28C840" }]} />
        </View>
        <Text style={styles.codeLang}>{language}</Text>
        <Pressable onPress={handleCopy} style={styles.copyBtn} hitSlop={8}>
          <Feather
            name={copied ? "check" : "copy"}
            size={13}
            color={copied ? "#28C840" : "#8B949E"}
          />
          <Text style={[styles.copyText, { color: copied ? "#28C840" : "#8B949E" }]}>
            {copied ? "Copied!" : "Copy"}
          </Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.codeText}>{code}</Text>
      </ScrollView>
    </View>
  );
}

function renderTextWithInlineCode(text: string, textColor: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <Text key={i} style={[styles.inlineCode, { backgroundColor: "#1E1E2E", color: "#A78BFA" }]}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return (
      <Text key={i} style={{ color: textColor }}>
        {part}
      </Text>
    );
  });
}

function TextSegment({ content, textColor }: { content: string; textColor: string }) {
  const lines = content.split("\n").filter((l, i, arr) => !(i === 0 && l === "") && !(i === arr.length - 1 && l === ""));
  return (
    <View style={{ gap: 2 }}>
      {lines.map((line, i) => {
        if (line.startsWith("### ")) {
          return (
            <Text key={i} style={[styles.h3, { color: textColor }]}>{line.slice(4)}</Text>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <Text key={i} style={[styles.h2, { color: textColor }]}>{line.slice(3)}</Text>
          );
        }
        if (line.startsWith("# ")) {
          return (
            <Text key={i} style={[styles.h1, { color: textColor }]}>{line.slice(2)}</Text>
          );
        }
        if (line.startsWith("**") && line.endsWith("**")) {
          return (
            <Text key={i} style={[styles.bold, { color: textColor }]}>{line.slice(2, -2)}</Text>
          );
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.bullet, { color: textColor }]}>•</Text>
              <Text style={[styles.text, { color: textColor, flex: 1 }]}>
                {renderTextWithInlineCode(line.slice(2), textColor)}
              </Text>
            </View>
          );
        }
        if (/^\d+\. /.test(line)) {
          const num = line.match(/^(\d+)\. /)?.[1] ?? "1";
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.numBullet, { color: textColor }]}>{num}.</Text>
              <Text style={[styles.text, { color: textColor, flex: 1 }]}>
                {renderTextWithInlineCode(line.replace(/^\d+\. /, ""), textColor)}
              </Text>
            </View>
          );
        }
        if (line === "") return <View key={i} style={{ height: 6 }} />;
        return (
          <Text key={i} style={[styles.text, { color: textColor }]}>
            {renderTextWithInlineCode(line, textColor)}
          </Text>
        );
      })}
    </View>
  );
}

export function MessageBubble({ message }: Props) {
  const colors = useColors();
  const isUser = message.role === "user";
  const segments = parseContent(message.content);
  const hasCode = segments.some((s) => s.type === "code");

  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      style={[styles.wrapper, isUser ? styles.userWrapper : styles.aiWrapper]}
    >
      {!isUser && (
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>M</Text>
        </View>
      )}
      <View
        style={[
          styles.bubble,
          hasCode && { maxWidth: "95%" },
          isUser
            ? [styles.userBubble, { backgroundColor: colors.primary }]
            : [styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border }],
        ]}
      >
        {segments.map((seg, i) =>
          seg.type === "code" ? (
            <CodeBlock key={i} code={seg.content} language={seg.language ?? "code"} />
          ) : seg.content.trim() ? (
            <TextSegment
              key={i}
              content={seg.content}
              textColor={isUser ? "#FFFFFF" : colors.foreground}
            />
          ) : null
        )}
        {message.isStreaming && (
          <Text style={[styles.cursor, { color: colors.accent }]}>▋</Text>
        )}
        {!message.isStreaming && message.content.length > 0 && (
          <Text
            style={[
              styles.time,
              {
                color: isUser ? "rgba(255,255,255,0.5)" : colors.mutedForeground,
              },
            ]}
          >
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    marginVertical: 4,
    paddingHorizontal: 12,
    gap: 8,
  },
  userWrapper: { justifyContent: "flex-end" },
  aiWrapper: { justifyContent: "flex-start" },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    flexShrink: 0,
  },
  avatarText: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_700Bold" },
  bubble: {
    maxWidth: "85%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  userBubble: { borderBottomRightRadius: 4 },
  aiBubble: { borderBottomLeftRadius: 4, borderWidth: 1 },
  text: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
  },
  h1: { fontSize: 18, fontFamily: "Inter_700Bold", lineHeight: 24, marginTop: 4 },
  h2: { fontSize: 16, fontFamily: "Inter_700Bold", lineHeight: 22, marginTop: 2 },
  h3: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 21 },
  bold: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 22 },
  bulletRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "flex-start",
  },
  bullet: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    marginTop: 0,
  },
  numBullet: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Inter_500Medium",
    width: 20,
  },
  inlineCode: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  codeBlock: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
    marginVertical: 2,
  },
  codeHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#21262D",
  },
  codeDots: {
    flexDirection: "row",
    gap: 5,
    marginRight: 8,
  },
  codeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  codeLang: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#8B949E",
    textTransform: "lowercase",
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#21262D",
  },
  copyText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  codeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 20,
    color: "#E6EDF3",
    padding: 12,
  },
  cursor: { fontSize: 16 },
  time: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
    textAlign: "right",
  },
});
