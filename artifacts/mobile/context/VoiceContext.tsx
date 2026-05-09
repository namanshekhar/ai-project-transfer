import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";

const WAKE_PHRASES = ["hi mogus", "hey mogus", "mogus ai", "hello mogus"];
const VOICE_KEY = "@mogusai_voice_enabled";
const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export interface VoiceContextType {
  isVoiceControlEnabled: boolean;
  isListeningForWakeWord: boolean;
  wakeWordDetected: boolean;
  isRecording: boolean;
  isSpeaking: boolean;
  currentTranscript: string;
  toggleVoiceControl: () => Promise<void>;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  dismissWakeWord: () => void;
  startWakeWordListening: () => void;
  stopWakeWordListening: () => void;
}

const VoiceContext = createContext<VoiceContextType | null>(null);

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const [isVoiceControlEnabled, setIsVoiceControlEnabled] = useState(false);
  const [isListeningForWakeWord, setIsListeningForWakeWord] = useState(false);
  const [wakeWordDetected, setWakeWordDetected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState("");

  const recordingRef = useRef<Audio.Recording | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const wakeWordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(VOICE_KEY).then((val) => {
      if (val === "true") setIsVoiceControlEnabled(true);
    });
  }, []);

  const stopWakeWordListening = useCallback(() => {
    if (Platform.OS === "web") {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    }
    if (wakeWordTimerRef.current) {
      clearInterval(wakeWordTimerRef.current);
      wakeWordTimerRef.current = null;
    }
    setIsListeningForWakeWord(false);
    setCurrentTranscript("");
  }, []);

  const startWakeWordListening = useCallback(() => {
    if (Platform.OS === "web") {
      const SpeechRecog =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecog) return;

      const recognition = new SpeechRecog();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = Array.from(event.results)
          .map((r) => r[0].transcript.toLowerCase())
          .join(" ");

        setCurrentTranscript(transcript);

        const detected = WAKE_PHRASES.some((phrase) =>
          transcript.includes(phrase)
        );

        if (detected) {
          recognition.stop();
          setWakeWordDetected(true);
          setIsListeningForWakeWord(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      };

      recognition.onerror = () => {
        setTimeout(() => {
          if (isVoiceControlEnabled && !wakeWordDetected) {
            startWakeWordListening();
          }
        }, 1000);
      };

      recognition.onend = () => {
        if (isVoiceControlEnabled && !wakeWordDetected) {
          setTimeout(() => recognition.start(), 500);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
      setIsListeningForWakeWord(true);
    } else {
      setIsListeningForWakeWord(true);
    }
  }, [isVoiceControlEnabled, wakeWordDetected]);

  useEffect(() => {
    if (isVoiceControlEnabled) {
      startWakeWordListening();
    } else {
      stopWakeWordListening();
      setWakeWordDetected(false);
    }

    return () => {
      stopWakeWordListening();
    };
  }, [isVoiceControlEnabled]);

  const toggleVoiceControl = useCallback(async () => {
    const next = !isVoiceControlEnabled;
    setIsVoiceControlEnabled(next);
    await AsyncStorage.setItem(VOICE_KEY, next ? "true" : "false");
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (!next) {
      setWakeWordDetected(false);
    }
  }, [isVoiceControlEnabled]);

  const dismissWakeWord = useCallback(() => {
    setWakeWordDetected(false);
    setCurrentTranscript("");
    if (isVoiceControlEnabled) {
      setTimeout(() => startWakeWordListening(), 1500);
    }
  }, [isVoiceControlEnabled, startWakeWordListening]);

  const startRecording = useCallback(async () => {
    if (Platform.OS === "web") return;
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") return;
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      recordingRef.current = rec;
      setIsRecording(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    const rec = recordingRef.current;
    if (!rec) return null;
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      if (Platform.OS !== "web") {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      if (!uri) return null;

      const { fetch: expoFetch } = await import("expo/fetch");
      const fileResp = await expoFetch(uri);
      const blob = await fileResp.blob();
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve((reader.result as string).split(",")[1] ?? "");
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const response = await expoFetch(`${BASE_URL}/api/chat/transcribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64: base64, mimeType: "audio/mp4" }),
      });
      const data = (await response.json()) as { transcript?: string };
      return data.transcript ?? null;
    } catch {
      recordingRef.current = null;
      setIsRecording(false);
      return null;
    }
  }, []);

  return (
    <VoiceContext.Provider
      value={{
        isVoiceControlEnabled,
        isListeningForWakeWord,
        wakeWordDetected,
        isRecording,
        isSpeaking,
        currentTranscript,
        toggleVoiceControl,
        startRecording,
        stopRecording,
        dismissWakeWord,
        startWakeWordListening,
        stopWakeWordListening,
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used inside VoiceProvider");
  return ctx;
}
