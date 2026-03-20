import { Tabs } from "expo-router";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { CommonActions } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";

import { HapticTab } from "@/components/haptic-tab";
import { useTheme } from "@/contexts/theme-context";
import JellyIcon from "@/assets/icons/jellyIcon";

export default function TabLayout() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: "Jellies",
          tabBarIcon: ({ color, size }) => (
            <JellyIcon color={color} size={size} />
          ),
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [
                  { name: "feed", state: { routes: [{ name: "index" }] } },
                ],
              }),
            );
          },
        })}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles-outline" size={size} color={color} />
          ),
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [
                  { name: "chat", state: { routes: [{ name: "index" }] } },
                ],
              }),
            );
          },
        })}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [
                  { name: "profile", state: { routes: [{ name: "index" }] } },
                ],
              }),
            );
          },
        })}
      />
    </Tabs>
  );
}
