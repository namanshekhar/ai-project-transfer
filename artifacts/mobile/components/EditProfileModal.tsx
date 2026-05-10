import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function EditProfileModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, changePassword } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [showPwSection, setShowPwSection] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter your display name.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), bio: bio.trim() });
      if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!newPw.trim()) { Alert.alert("Error", "Please enter a new password."); return; }
    if (newPw.length < 6) { Alert.alert("Error", "Password must be at least 6 characters."); return; }
    if (newPw !== confirmPw) { Alert.alert("Error", "Passwords do not match."); return; }
    setChangingPw(true);
    try {
      await changePassword(currentPw, newPw);
      if (Platform.OS !== "web") await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Password Changed", "Your password has been updated successfully.");
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      setShowPwSection(false);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to change password.");
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color="rgba(255,255,255,0.6)" />
          </Pressable>
          <Text style={styles.title}>Edit Profile</Text>
          <Pressable style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save"}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user?.name ?? "U").charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.avatarHint}>Tap to change avatar (coming soon)</Text>
          </View>

          {/* Display Name */}
          <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your display name"
            placeholderTextColor="rgba(255,255,255,0.25)"
            maxLength={40}
          />

          {/* Bio */}
          <Text style={styles.fieldLabel}>BIO</Text>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={setBio}
            placeholder="Short bio (optional)"
            placeholderTextColor="rgba(255,255,255,0.25)"
            multiline
            maxLength={120}
          />

          {/* Email (read-only) */}
          <Text style={styles.fieldLabel}>EMAIL</Text>
          <View style={[styles.input, styles.readonlyInput]}>
            <Text style={styles.readonlyText}>{user?.email ?? ""}</Text>
            <View style={styles.readonlyBadge}>
              <Text style={styles.readonlyBadgeText}>{user?.provider === "google" ? "Google" : user?.provider === "facebook" ? "Facebook" : "Email"}</Text>
            </View>
          </View>

          {/* Password section */}
          {user?.provider === "email" && (
            <>
              <Pressable style={styles.pwToggle} onPress={() => setShowPwSection((v) => !v)}>
                <Feather name="lock" size={16} color="#7C3AED" />
                <Text style={styles.pwToggleText}>
                  {showPwSection ? "Hide password section" : "Change Password"}
                </Text>
                <Feather name={showPwSection ? "chevron-up" : "chevron-down"} size={16} color="rgba(255,255,255,0.4)" />
              </Pressable>

              {showPwSection && (
                <View style={styles.pwSection}>
                  <Text style={styles.fieldLabel}>CURRENT PASSWORD</Text>
                  <TextInput
                    style={styles.input}
                    value={currentPw}
                    onChangeText={setCurrentPw}
                    placeholder="Leave blank if not yet set"
                    placeholderTextColor="rgba(255,255,255,0.25)"
                    secureTextEntry
                  />
                  <Text style={styles.fieldLabel}>NEW PASSWORD</Text>
                  <TextInput
                    style={styles.input}
                    value={newPw}
                    onChangeText={setNewPw}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor="rgba(255,255,255,0.25)"
                    secureTextEntry
                  />
                  <Text style={styles.fieldLabel}>CONFIRM NEW PASSWORD</Text>
                  <TextInput
                    style={styles.input}
                    value={confirmPw}
                    onChangeText={setConfirmPw}
                    placeholder="Repeat new password"
                    placeholderTextColor="rgba(255,255,255,0.25)"
                    secureTextEntry
                  />
                  <Pressable
                    style={[styles.changePwBtn, changingPw && { opacity: 0.6 }]}
                    onPress={handleChangePassword}
                    disabled={changingPw}
                  >
                    <Feather name="shield" size={15} color="#FFFFFF" />
                    <Text style={styles.changePwBtnText}>{changingPw ? "Changing..." : "Change Password"}</Text>
                  </Pressable>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  closeBtn: { padding: 8 },
  title: { color: "#FFFFFF", fontSize: 17, fontFamily: "Inter_600SemiBold" },
  saveBtn: {
    backgroundColor: "#7C3AED",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 8 },
  avatarSection: { alignItems: "center", gap: 8, paddingVertical: 20 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFF", fontSize: 34, fontFamily: "Inter_700Bold" },
  avatarHint: { color: "rgba(255,255,255,0.35)", fontSize: 12, fontFamily: "Inter_400Regular" },
  fieldLabel: {
    color: "rgba(255,255,255,0.35)",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#111111",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  bioInput: { minHeight: 80, textAlignVertical: "top" },
  readonlyInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  readonlyText: { color: "rgba(255,255,255,0.5)", fontSize: 15, fontFamily: "Inter_400Regular" },
  readonlyBadge: {
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  readonlyBadgeText: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_500Medium" },
  pwToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: "#111111",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(124,58,237,0.25)",
  },
  pwToggleText: { flex: 1, color: "#7C3AED", fontSize: 14, fontFamily: "Inter_500Medium" },
  pwSection: { gap: 8 },
  changePwBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#7C3AED",
    marginTop: 4,
  },
  changePwBtnText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
