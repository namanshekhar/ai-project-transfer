import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { FloatingNav } from "@/components/FloatingNav";

export default function TabLayout() {
  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="tools" />
        <Tabs.Screen name="news" />
        <Tabs.Screen name="settings" />
      </Tabs>
      <FloatingNav />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
