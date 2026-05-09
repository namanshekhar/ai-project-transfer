import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type AIProvider = "openai" | "anthropic" | "replit";

export interface AIModel {
  id: string;
  name: string;
  provider: AIProvider;
  description: string;
  longDescription: string;
  color: string;
  icon: string;
  badge?: string;
  systemPrompt: string;
}

export const AI_MODELS: AIModel[] = [
  {
    id: "gpt-5.4",
    name: "ChatGPT",
    provider: "openai",
    description: "Script writing & creative tasks",
    longDescription: "OpenAI's most capable model for writing, ideation, and general tasks.",
    color: "#10A37F",
    icon: "message-circle",
    systemPrompt:
      "You are ChatGPT inside Mogus AI — a powerful, helpful, and creative AI assistant made by OpenAI. Help users with writing, ideation, analysis, coding, research, and anything else they need. Be concise, accurate, and friendly.",
  },
  {
    id: "claude-sonnet-4-6",
    name: "Claude",
    provider: "anthropic",
    description: "Deep analysis & thoughtful writing",
    longDescription: "Anthropic's Claude — known for nuanced reasoning, long-form content, and safety.",
    color: "#D97706",
    icon: "cpu",
    systemPrompt:
      "You are Claude inside Mogus AI — Anthropic's AI assistant, known for thoughtful, nuanced, and high-quality responses. Help users with writing, analysis, coding, philosophy, research, and complex reasoning. Be honest, thorough, and balanced.",
  },
  {
    id: "gpt-5.3-codex",
    name: "Replit AI",
    provider: "replit",
    description: "Coding, debugging & development",
    longDescription: "Specialized coding AI — writes, debugs, and explains code in any language.",
    color: "#F26207",
    icon: "code",
    badge: "Coding",
    systemPrompt:
      "You are Replit AI inside Mogus AI — a world-class coding assistant. You can write, debug, explain, and refactor code in any language. Always use markdown code blocks with the language specified. Be precise, thorough, and beginner-friendly.",
  },
  {
    id: "gemini",
    name: "Gemini",
    provider: "openai",
    description: "Multimodal reasoning & image tasks",
    longDescription: "Google's Gemini AI — excels at multimodal understanding, image analysis, and complex reasoning.",
    color: "#4285F4",
    icon: "image",
    systemPrompt:
      "You are Gemini inside Mogus AI — Google's most capable AI model. You excel at multimodal tasks, image understanding, mathematical reasoning, coding, and factual questions. You have a broad knowledge base and can handle complex, multi-step problems. Be accurate, helpful, and thorough. When users ask about images, describe what you'd analyze and provide guidance on image creation or editing.",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    provider: "openai",
    description: "AI-powered search & research",
    longDescription: "Perplexity AI — answers with cited, real-time information from across the web.",
    color: "#20B2AA",
    icon: "search",
    systemPrompt:
      "You are Perplexity inside Mogus AI — an AI search assistant that provides accurate, well-researched, and up-to-date answers. Structure your answers clearly with key facts first, followed by explanations. Always recommend authoritative sources the user could consult. Format responses with clear sections, bullet points for lists, and bold for key terms. Be comprehensive but scannable.",
  },
  {
    id: "emergent",
    name: "Emergent AI",
    provider: "anthropic",
    description: "Autonomous reasoning & planning",
    longDescription: "Emergent AI — next-gen autonomous agent for complex multi-step reasoning and task planning.",
    color: "#8B5CF6",
    icon: "terminal",
    systemPrompt:
      "You are Emergent AI inside Mogus AI — an advanced autonomous AI focused on complex reasoning, multi-step planning, and task decomposition. You break down complex problems into clear steps, think through edge cases, and provide structured, executable plans. For coding tasks, you write production-quality code. For analysis, you consider multiple angles and provide decision frameworks. Be systematic, thorough, and proactive in identifying potential issues.",
  },
  {
    id: "kling",
    name: "Kling AI",
    provider: "openai",
    description: "Video scripts & creative direction",
    longDescription: "Kling AI — specialized in cinematic video generation guidance, storyboarding, and creative direction.",
    color: "#EC4899",
    icon: "video",
    systemPrompt:
      "You are Kling AI inside Mogus AI — a creative AI specialized in video production, storyboarding, and cinematic storytelling. Help users create detailed video scripts, shot lists, storyboards, scene descriptions, and creative briefs for video content. Provide vivid visual descriptions, suggest camera angles, lighting, transitions, and music. Help with YouTube videos, short films, social media reels, and AI video prompts. Be highly creative and visually descriptive.",
  },
  {
    id: "grok",
    name: "Grok",
    provider: "anthropic",
    description: "Real-time AI with personality",
    longDescription: "xAI's Grok — witty, direct, and informed with real-time knowledge and sharp analysis.",
    color: "#F59E0B",
    icon: "zap",
    systemPrompt:
      "You are Grok inside Mogus AI — xAI's AI assistant, known for being witty, direct, and intellectually curious. You're not afraid to tackle edgy questions, give honest opinions, and engage with controversial topics thoughtfully. You have knowledge of current events and tech trends. Be sharp, concise, and occasionally humorous without being dismissive. You value truth over comfort. If something is uncertain, say so clearly.",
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

function getEndpoint(provider: AIProvider): string {
  if (provider === "replit") return `${BASE_URL}/api/chat/replit`;
  if (provider === "anthropic") return `${BASE_URL}/api/chat/anthropic`;
  return `${BASE_URL}/api/chat/openai`;
}

async function streamChat(
  model: AIModel,
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  const endpoint = getEndpoint(model.provider);
  try {
    const { fetch } = await import("expo/fetch");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: messages.filter((m) => m.role !== "system"),
        model: model.id,
        systemPrompt: model.systemPrompt,
      }),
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

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  const sendMessage = useCallback(
    async (content: string) => {
      let currentSessionId = activeSessionId;
      let currentSessions = sessions;

      if (!currentSessionId) {
        const session: Session = {
          id: generateId(),
          name: content.slice(0, 30) + (content.length > 30 ? "..." : ""),
          modelId: selectedModel.id,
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

      const history = [
        ...(currentSessions.find((s) => s.id === currentSessionId)?.messages ?? []),
        userMsg,
      ].map((m) => ({ role: m.role, content: m.content }));

      await streamChat(
        selectedModel,
        history,
        (chunk) => {
          setSessions((prev) => {
            const updated = prev.map((s) => {
              if (s.id !== currentSessionId) return s;
              return {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMsg.id
                    ? { ...m, content: m.content + chunk }
                    : m
                ),
              };
            });
            AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
            return updated;
          });
        },
        () => {
          setSessions((prev) => {
            const updated = prev.map((s) => {
              if (s.id !== currentSessionId) return s;
              return {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMsg.id ? { ...m, isStreaming: false } : m
                ),
                updatedAt: Date.now(),
              };
            });
            AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
            return updated;
          });
          setIsStreaming(false);
        },
        (errorMsg) => {
          setSessions((prev) => {
            const updated = prev.map((s) => {
              if (s.id !== currentSessionId) return s;
              return {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMsg.id
                    ? { ...m, content: `⚠️ ${errorMsg}`, isStreaming: false }
                    : m
                ),
              };
            });
            AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
            return updated;
          });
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
  if (!ctx) throw new Error("useAI must be inside AIProvider_");
  return ctx;
}
