import { Camera } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Alert, Linking, Platform } from "react-native";
import { Audio } from "expo-av";

export type PermissionStatus = "granted" | "denied" | "undetermined";

export interface DevicePermissions {
  microphone: PermissionStatus;
  camera: PermissionStatus;
  location: PermissionStatus;
  notifications: PermissionStatus;
}

interface PermissionsContextType {
  permissions: DevicePermissions;
  isLoading: boolean;
  requestMicrophone: () => Promise<void>;
  requestCamera: () => Promise<void>;
  requestLocation: () => Promise<void>;
  requestNotifications: () => Promise<void>;
  requestAll: () => Promise<void>;
  openSettings: () => void;
  grantedCount: number;
}

const PermissionsContext = createContext<PermissionsContextType | null>(null);

const DEFAULT: DevicePermissions = {
  microphone: "undetermined",
  camera: "undetermined",
  location: "undetermined",
  notifications: "undetermined",
};

function toStatus(status: string): PermissionStatus {
  if (status === "granted") return "granted";
  if (status === "denied") return "denied";
  return "undetermined";
}

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<DevicePermissions>(DEFAULT);
  const [isLoading, setIsLoading] = useState(true);

  const checkAll = useCallback(async () => {
    try {
      const [mic, cam, loc, notif] = await Promise.all([
        Audio.getPermissionsAsync(),
        Camera.getCameraPermissionsAsync(),
        Location.getForegroundPermissionsAsync(),
        Notifications.getPermissionsAsync(),
      ]);
      setPermissions({
        microphone: toStatus(mic.status),
        camera: toStatus(cam.status),
        location: toStatus(loc.status),
        notifications: toStatus(notif.status),
      });
    } catch {
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAll();
  }, [checkAll]);

  const requestMicrophone = useCallback(async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissions((p) => ({ ...p, microphone: toStatus(status) }));
    } catch {}
  }, []);

  const requestCamera = useCallback(async () => {
    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissions((p) => ({ ...p, camera: toStatus(status) }));
    } catch {}
  }, []);

  const requestLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissions((p) => ({ ...p, location: toStatus(status) }));
    } catch {}
  }, []);

  const requestNotifications = useCallback(async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (Platform.OS !== "web") await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissions((p) => ({ ...p, notifications: toStatus(status) }));
    } catch {}
  }, []);

  const requestAll = useCallback(async () => {
    await requestMicrophone();
    await requestCamera();
    await requestLocation();
    await requestNotifications();
    if (Platform.OS !== "web") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [requestMicrophone, requestCamera, requestLocation, requestNotifications]);

  const openSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  const grantedCount = Object.values(permissions).filter(
    (s) => s === "granted"
  ).length;

  return (
    <PermissionsContext.Provider
      value={{
        permissions,
        isLoading,
        requestMicrophone,
        requestCamera,
        requestLocation,
        requestNotifications,
        requestAll,
        openSettings,
        grantedCount,
      }}
    >
      {children}
    </PermissionsContext.Provider>
  );
}

export function usePermissions() {
  const ctx = useContext(PermissionsContext);
  if (!ctx) throw new Error("usePermissions must be inside PermissionsProvider");
  return ctx;
}
