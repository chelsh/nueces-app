import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";

export default function VerificationSuccessScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const handleConfirm = () => {
    // setting 화면으로 돌아가기
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-circle" size={80} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          Email Verified!
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Your email has been successfully verified.
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]}>
          You can now delete and reinstall the app without losing your account.
          Just make sure to log in with the same email address.
        </Text>

        <Button
          title="Confirm"
          onPress={handleConfirm}
          style={styles.button}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 16,
  },
  button: {
    marginTop: 24,
    minWidth: 200,
  },
});
