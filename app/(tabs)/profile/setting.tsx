import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/theme-context";
import { useAuth } from "@/contexts/auth-context";
import { deleteAccount } from "@/lib/auth";

export default function SettingScreen() {
  const router = useRouter();
  const { isLightMode, toggleTheme, colors } = useTheme();
  const { user, logout } = useAuth();

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAccount();
              await logout();
              router.replace("/login" as any);
            } catch {
              Alert.alert("Error", "Failed to delete account. Please try again.");
            }
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    const message = user?.emailVerified
      ? "If you want to access this account again, please log in with the email linked to it. Do you want to log out?"
      : "If you log out without verifying your email, you will not be able to access this account again. Do you want to log out?";

    Alert.alert("Log Out", message, [
      {
        text: "cancel",
        style: "cancel",
      },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login" as any);
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
          Account
        </Text>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={() => router.push("/(tabs)/profile/verifyEmail")}
          disabled={user?.emailVerified}
        >
          <Text
            style={[
              styles.menuText,
              {
                color: user?.emailVerified
                  ? colors.textTertiary
                  : colors.textSecondary,
              },
            ]}
          >
            {user?.emailVerified ? "Email Verified" : "Verify Email"}
          </Text>
          {user?.emailVerified && (
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={colors.primary}
            />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
          Display
        </Text>
        <View style={[styles.menuItem, { backgroundColor: colors.card }]}>
          <Text style={[styles.menuText, { color: colors.textSecondary }]}>
            Light Mode
          </Text>
          <Switch
            value={isLightMode}
            onValueChange={toggleTheme}
            trackColor={{ false: "#ccc", true: colors.primary }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
          Support
        </Text>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={() => router.push("/(tabs)/profile/privacyPolicy")}
        >
          <Text style={[styles.menuText, { color: colors.textSecondary }]}>
            Privacy Policy
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.textTertiary}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={() =>
            Alert.alert(
              "Contact Support",
              "Please send an email to jellydrop.app@gmail.com for any questions or feedback.",
            )
          }
        >
          <Text style={[styles.menuText, { color: colors.textSecondary }]}>
            Contact Support
          </Text>
          <Ionicons name="mail-outline" size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
          Safety
        </Text>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={() => router.push("/(tabs)/profile/blockedUsers")}
        >
          <Text style={[styles.menuText, { color: colors.textSecondary }]}>
            Blocked Users
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.textTertiary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
          Account Actions
        </Text>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={handleLogout}
        >
          <Text style={[styles.menuText, { color: "#FF3B30" }]}>Log Out</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.menuItem, { backgroundColor: colors.card }]}
          onPress={handleDeleteAccount}
        >
          <Text style={[styles.menuText, { color: "#FF3B30" }]}>
            Delete Account
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  menuText: {
    fontSize: 16,
  },
});
