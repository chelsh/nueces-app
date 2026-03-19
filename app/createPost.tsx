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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";

export default function CreatePostScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const createPostMutation = useMutation({
    mutationFn: async () => {
      await api.post("/posts", {
        title: title.trim(),
        content: content.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recentPosts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      router.back();
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to make a jelly",
      );
    },
  });

  const handleSubmit = () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title for your jelly");
      return;
    }
    if (!content.trim()) {
      Alert.alert("Error", "Please enter content for your jelly message");
      return;
    }

    createPostMutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Title
          </Text>
          <TextInput
            style={[
              styles.titleInput,
              {
                borderColor: colors.inputBorder,
                backgroundColor: colors.input,
                color: colors.text,
              },
            ]}
            placeholder="Enter jelly title..."
            placeholderTextColor={colors.placeholder}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Content
          </Text>
          <TextInput
            style={[
              styles.contentInput,
              {
                borderColor: colors.inputBorder,
                backgroundColor: colors.input,
                color: colors.text,
              },
            ]}
            placeholder="What's on your mind?"
            placeholderTextColor={colors.placeholder}
            value={content}
            onChangeText={setContent}
            multiline
            maxLength={5000}
            textAlignVertical="top"
          />

          <View style={styles.buttonContainer}>
            <Button
              title="Cancel"
              onPress={() => router.back()}
              variant="outline"
              style={{ flex: 1 }}
            />
            <Button
              title="Make Jelly"
              onPress={handleSubmit}
              loading={createPostMutation.isPending}
              disabled={!title.trim() || !content.trim()}
              style={{ flex: 1 }}
            />
          </View>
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
    padding: 16,
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  titleInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  contentInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 200,
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: "auto",
    paddingBottom: 16,
  },
});
