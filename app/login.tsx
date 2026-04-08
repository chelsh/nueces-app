import React, { useState } from "react";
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
import { sendEmailCode, verifyAndLogin } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";
import { useAuth } from "@/contexts/auth-context";

type LoginMode = "initial" | "email" | "guest";

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { login: guestLogin, setUser } = useAuth();
  const [mode, setMode] = useState<LoginMode>("initial");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  const sendCodeMutation = useMutation({
    mutationFn: async () => {
      await sendEmailCode(email.trim());
    },
    onSuccess: () => {
      setCodeSent(true);
      Alert.alert("Success", "Verification code has been sent to your email");
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to send verification code",
      );
    },
  });

  const loginMutation = useMutation({
    mutationFn: async () => {
      return await verifyAndLogin(email.trim(), code.trim());
    },
    onSuccess: (data) => {
      setUser(data.user);
      router.replace("/");
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to verify and login",
      );
    },
  });

  const guestLoginMutation = useMutation({
    mutationFn: async () => {
      await guestLogin();
    },
    onSuccess: () => {
      router.replace("/");
    },
    onError: (error: any) => {
      Alert.alert("Error", "Failed to login as guest");
    },
  });

  const handleSendCode = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    sendCodeMutation.mutate();
  };

  const handleLogin = () => {
    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert("Error", "Please enter a valid 6-digit code");
      return;
    }

    loginMutation.mutate();
  };

  const handleGuestLogin = () => {
    guestLoginMutation.mutate();
  };

  if (mode === "initial") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]}>
            Welcome to JellyDrop
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Choose how you want to continue
          </Text>

          <View style={styles.buttonContainer}>
            <Button
              title="Login with Email"
              onPress={() => setMode("email")}
              style={styles.button}
            />
            <Button
              title="Continue as Guest"
              onPress={handleGuestLogin}
              loading={guestLoginMutation.isPending}
              style={styles.button}
            />
          </View>
        </View>
      </View>
    );
  }

  if (mode === "email") {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        enabled={Platform.OS === "ios" && !Platform.isPad}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.form}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              Login with Email
            </Text>
            <Text style={[styles.formDescription, { color: colors.textSecondary }]}>
              Enter your email to receive a verification code. If you don&apos;t have
              an account, one will be created for you.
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
              <>
                <Button
                  title="Send Verification Code"
                  onPress={handleSendCode}
                  loading={sendCodeMutation.isPending}
                  disabled={!email.trim()}
                  style={styles.button}
                />
                <Button
                  title="Back"
                  onPress={() => setMode("initial")}
                  variant="outline"
                  style={styles.button}
                />
              </>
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
                  title="Login"
                  onPress={handleLogin}
                  loading={loginMutation.isPending}
                  disabled={code.trim().length !== 6}
                  style={styles.button}
                />
                <Button
                  title="Resend Code"
                  onPress={handleSendCode}
                  loading={sendCodeMutation.isPending}
                  variant="outline"
                  style={styles.button}
                />
                <Button
                  title="Back"
                  onPress={() => {
                    setMode("initial");
                    setCodeSent(false);
                    setCode("");
                    setEmail("");
                  }}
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

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 48,
  },
  buttonContainer: {
    width: "100%",
    maxWidth: 400,
  },
  button: {
    marginBottom: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  form: {
    padding: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  formDescription: {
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
});
