import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // 쿨다운 타이머
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const sendCodeMutation = useMutation({
    mutationFn: async () => {
      await api.post("/auth/send-verification-code", { email: email.trim() });
    },
    onSuccess: () => {
      setCodeSent(true);
      setResendCooldown(30);
      Alert.alert("Success", "Verification code has been sent to your email");
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to send verification code",
      );
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      await api.post("/auth/verify-email", {
        email: email.trim(),
        code: code.trim(),
      });
    },
    onSuccess: () => {
      router.replace("/(tabs)/profile/verificationSuccess");
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to verify email",
      );
    },
  });

  const handleSendCode = () => {
    // Email 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    sendCodeMutation.mutate();
  };

  const handleVerify = () => {
    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert("Error", "Please enter a valid 6-digit code");
      return;
    }

    verifyEmailMutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      enabled={Platform.OS === "ios" && !Platform.isPad}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Enter your email address to receive a verification code. This will
            allow you to keep your account even if you delete the app.
          </Text>

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Email Address
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: colors.inputBorder,
                backgroundColor: colors.input,
                color: colors.text,
              },
            ]}
            placeholder="your-email@example.com"
            placeholderTextColor={colors.placeholder}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!codeSent}
          />

          {!codeSent ? (
            <Button
              title="Send Verification Code"
              onPress={handleSendCode}
              loading={sendCodeMutation.isPending}
              disabled={!email.trim()}
              style={styles.button}
            />
          ) : (
            <>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Verification Code
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.inputBorder,
                    backgroundColor: colors.input,
                    color: colors.text,
                  },
                ]}
                placeholder="Enter 6-digit code"
                placeholderTextColor={colors.placeholder}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
              />

              <Button
                title="Verify Email"
                onPress={handleVerify}
                loading={verifyEmailMutation.isPending}
                disabled={code.trim().length !== 6}
                style={styles.button}
              />

              <Button
                title={
                  resendCooldown > 0
                    ? `Resend Code (${resendCooldown}s)`
                    : "Resend Code"
                }
                onPress={handleSendCode}
                loading={sendCodeMutation.isPending}
                disabled={resendCooldown > 0 || sendCodeMutation.isPending}
                variant="outline"
                style={styles.button}
              />
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  form: {
    padding: 20,
    flex: 1,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  button: {
    marginBottom: 12,
  },
});
