import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type AIProvider = "openai" | "anthropic" | "replit";

export interface AIModel {
  id: string;
  name: string;
  provider: AIProvider | "external";
  description: string;
  color: string;
  icon: string;
  externalUrl?: string;
  badge?: string;
}

export const AI_MODELS: AIModel[] = [
  {
    id: "gpt-5.4",
    name: "ChatGPT",
    provider: "openai",
    description: "Script writing & general tasks",
    color: "#10A37F",
    icon: "message-circle",
  },
  {
    id: "claude-sonnet-4-6",
    name: "Claude",
    provider: "anthropic",
    description: "All-purpose AI assistant",
    color: "#D97706",
    icon: "cpu",
  },
  {
    id: "gpt-5.3-codex",
    name: "Replit AI",
    provider: "replit",
    description: "Coding, debugging & development",
    color: "#F26207",
    icon: "code",
    badge: "Coding",
  },
  {
    id: "gemini",
    name: "Gemini",
    provider: "external",
    description: "Image generation",
    color: "#4285F4",
    icon: "image",
    externalUrl: "https://gemini.google.com",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    provider: "external",
    description: "AI-powered search",
    color: "#20B2AA",
    icon: "search",
    externalUrl: "https://perplexity.ai",
  },
  {
    id: "emergent",
    name: "Emergent AI",
    provider: "external",
    description: "AI-powered coding",
    color: "#8B5CF6",
    icon: "terminal",
    externalUrl: "https://emergentmind.com",
  },
  {
    id: "kling",
    name: "Kling AI",
    provider: "external",
    description: "Video generation",
    color: "#EC4899",
    icon: "video",
    externalUrl: "https://klingai.com",
  },
  {
    id: "grok",
    name: "Grok",
    provider: "external",
    description: "Video & real-time AI",
    color: "#1DA1F2",
    icon: "zap",
    externalUrl: "https://grok.com",
  },
];

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

export interface Session {
  id: string;
  name: string;
  modelId: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

interface AIContextType {
  sessions: Session[];
  activeSessionId: string | null;
  activeSession: Session | null;
  selectedModel: AIModel;
  isStreaming: boolean;
  createSession: (modelId?: string) => Session;
  switchSession: (id: string) => void;
  deleteSession: (id: string) => void;
  setSelectedModel: (model: AIModel) => void;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
}

const SESSIONS_KEY = "@mogusai_sessions";
const AIContext = createContext<AIContextType | null>(null);

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

function getEndpoint(provider: string): string {
  if (provider === "replit") return `${BASE_URL}/api/chat/replit`;
  if (provider === "anthropic") return `${BASE_URL}/api/chat/anthropic`;
  return `${BASE_URL}/api/chat/openai`;
}

async function streamChat(
  provider: string,
  model: string,
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  const endpoint = getEndpoint(provider);
  try {
    const { fetch } = await import("expo/fetch");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, model }),
    });

    if (!response.body) {
      onError("No response stream");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) onChunk(data.content);
            if (data.done) onDone();
            if (data.error) onError(data.error);
          } catch {}
        }
      }
    }
    onDone();
  } catch {
    onError("Connection failed. Check your internet.");
  }
}

function generateId() {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

function getSystemPrompt(model: AIModel): string {
  if (model.provider === "replit") {
    return `You are Replit AI inside Mogus AI — a world-class coding assistant with full feature access. You can:
- Write, debug, explain and refactor code in any language
- Generate complete working apps and scripts
- Help with algorithms, data structures, APIs, databases
- Review code for bugs, performance, and security issues
- Explain complex technical concepts in simple terms

Always format code in markdown code blocks with the language specified (e.g. \`\`\`python). Be precise, practical, and thorough.`;
  }
  if (model.provider === "anthropic") {
    return "You are Mogus AI powered by Claude — a thoughtful, versatile AI assistant. Help with writing, analysis, coding, research, creativity, and anything the user needs. Be helpful, honest, and thorough.";
  }
  return "You are Mogus AI — a powerful and friendly AI assistant for creators. Help with script writing, content creation, ideation, and problem-solving. Be concise, creative, and engaging.";
}

export function AIProvider_({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<AIModel>(AI_MODELS[0]);
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SESSIONS_KEY).then((data) => {
      if (data) {
        try {
          const parsed = JSON.parse(data) as Session[];
          setSessions(parsed);
          if (parsed.length > 0) setActiveSessionId(parsed[0].id);
        } catch {}
      }
    });
  }, []);

  const saveSessions = useCallback(async (updated: Session[]) => {
    setSessions(updated);
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  }, []);

  const createSession = useCallback(
    (modelId?: string) => {
      const model =
        AI_MODELS.find((m) => m.id === (modelId ?? selectedModel.id)) ?? AI_MODELS[0];
      const session: Session = {
        id: generateId(),
        name: `Chat with ${model.name}`,
        modelId: model.id,
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const updated = [session, ...sessions];
      saveSessions(updated);
      setActiveSessionId(session.id);
      setSelectedModel(model);
      return session;
    },
    [sessions, selectedModel, saveSessions]
  );

  const switchSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, []);

  const deleteSession = useCallback(
    (id: string) => {
      const updated = sessions.filter((s) => s.id !== id);
      saveSessions(updated);
      if (activeSessionId === id) {
        setActiveSessionId(updated[0]?.id ?? null);
      }
    },
    [sessions, activeSessionId, saveSessions]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      let currentSessionId = activeSessionId;
      let currentSessions = sessions;

      if (!currentSessionId) {
        const model = selectedModel;
        const session: Session = {
          id: generateId(),
          name: content.slice(0, 30) + (content.length > 30 ? "..." : ""),
          modelId: model.id,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        currentSessions = [session, ...sessions];
        currentSessionId = session.id;
        setActiveSessionId(currentSessionId);
        setSessions(currentSessions);
      }

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content,
        timestamp: Date.now(),
      };

      const assistantMsg: Message = {
        id: generateId(),
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isStreaming: true,
      };

      const updateSession = (updater: (s: Session) => Session) => {
        setSessions((prev) => {
          const updated = prev.map((s) =>
            s.id === currentSessionId ? updater(s) : s
          );
          AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
          return updated;
        });
      };

      updateSession((s) => ({
        ...s,
        messages: [...s.messages, userMsg, assistantMsg],
        updatedAt: Date.now(),
      }));

      setIsStreaming(true);

      const session = currentSessions.find((s) => s.id === currentSessionId);
      const model =
        AI_MODELS.find((m) => m.id === (session?.modelId ?? selectedModel.id)) ??
        selectedModel;

      if (model.provider === "external") {
        updateSession((s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantMsg.id
              ? {
                  ...m,
                  content: `**${model.name}** is an external tool. Tap its card in the Tools tab to open it in your browser.\n\nI'm your built-in Mogus AI — let me know how I can help you!`,
                  isStreaming: false,
                }
              : m
          ),
        }));
        setIsStreaming(false);
        return;
      }

      const systemPrompt = getSystemPrompt(model);

      const chatMessages = [
        { role: "system", content: systemPrompt },
        ...(session?.messages.filter((m) => !m.isStreaming) ?? []).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user", content },
      ];

      let accumulated = "";

      await streamChat(
        model.provider,
        model.id,
        chatMessages,
        (chunk) => {
          accumulated += chunk;
          updateSession((s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === assistantMsg.id ? { ...m, content: accumulated } : m
            ),
          }));
        },
        () => {
          updateSession((s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === assistantMsg.id ? { ...m, isStreaming: false } : m
            ),
            updatedAt: Date.now(),
          }));
          setIsStreaming(false);
        },
        (err) => {
          updateSession((s) => ({
            ...s,
            messages: s.messages.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: `Error: ${err}`, isStreaming: false }
                : m
            ),
          }));
          setIsStreaming(false);
        }
      );
    },
    [activeSessionId, sessions, selectedModel]
  );

  const clearMessages = useCallback(() => {
    if (!activeSessionId) return;
    setSessions((prev) => {
      const updated = prev.map((s) =>
        s.id === activeSessionId
          ? { ...s, messages: [], updatedAt: Date.now() }
          : s
      );
      AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, [activeSessionId]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;

  return (
    <AIContext.Provider
      value={{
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
      }}
    >
      {children}
    </AIContext.Provider>
  );
}

export function useAI() {
  const ctx = useContext(AIContext);
  if (!ctx) throw new Error("useAI must be used inside AIProvider_");
  return ctx;
}
