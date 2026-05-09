import AsyncStorage from "@react-native-async-storage/async-storage";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import React, { createContext, useCallback, useContext, useState } from "react";
import { Platform } from "react-native";

interface VoiceContextType {
  isVoiceControlEnabled: boolean;
  isRecording: boolean;
  isSpeaking: boolean;
  toggleVoiceControl: () => Promise<void>;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
}

const VoiceContext = createContext<VoiceContextType | null>(null);
const VOICE_KEY = "@mogusai_voice_enabled";
const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const [isVoiceControlEnabled, setIsVoiceControlEnabled] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  const toggleVoiceControl = useCallback(async () => {
    const next = !isVoiceControlEnabled;
    setIsVoiceControlEnabled(next);
    await AsyncStorage.setItem(VOICE_KEY, JSON.stringify(next));
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [isVoiceControlEnabled]);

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
      setRecording(rec);
      setIsRecording(true);
      if (Platform.OS !== "web") {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recording) return null;
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setIsRecording(false);
      if (Platform.OS !== "web") {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      if (!uri) return null;

      const { fetch: expoFetch } = await import("expo/fetch");
      const fileResp = await expoFetch(uri);
      const blob = await fileResp.blob();
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1] ?? "");
        };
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
      setRecording(null);
      setIsRecording(false);
      return null;
    }
  }, [recording]);

  return (
    <VoiceContext.Provider
      value={{
        isVoiceControlEnabled,
        isRecording,
        isSpeaking,
        toggleVoiceControl,
        startRecording,
        stopRecording,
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
