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
  TouchableOpacity,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/theme-context";
import { EMOTION_LABELS } from "@/constants/emotion";
import { emotionColors } from "@/constants/colors";
import JellyIcon from "@/assets/icons/jellyIcon";
import type { Emotion, EmotionVisibility } from "@/types/post";

const EMOTIONS = Object.keys(EMOTION_LABELS) as Emotion[];

export default function CreatePostScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const [emotionVisibility, setEmotionVisibility] =
    useState<EmotionVisibility>("VISIBLE");

  const createPostMutation = useMutation({
    mutationFn: async () => {
      await api.post("/posts", {
        title: title.trim(),
        content: content.trim(),
        ...(emotion ? { emotion, emotionVisibility } : {}),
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

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Emotion (optional)
          </Text>
          <View style={styles.emotionGrid}>
            {EMOTIONS.map((e) => {
              const selected = emotion === e;
              return (
                <TouchableOpacity
                  key={e}
                  style={[
                    styles.emotionChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.input,
                      borderColor: selected
                        ? colors.primary
                        : colors.inputBorder,
                    },
                  ]}
                  onPress={() => setEmotion(selected ? null : e)}
                >
                  <JellyIcon
                    color={selected ? "#fff" : emotionColors[e]}
                    size={16}
                    fill={selected ? "#fff" : emotionColors[e]}
                  />
                  <Text
                    style={[
                      styles.emotionChipText,
                      { color: selected ? "#fff" : emotionColors[e] },
                    ]}
                  >
                    {EMOTION_LABELS[e].label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {emotion && (
            <View style={styles.visibilityRow}>
              <Text
                style={[
                  styles.visibilityLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Show emotion to others
              </Text>
              <Switch
                value={emotionVisibility === "VISIBLE"}
                onValueChange={(v) =>
                  setEmotionVisibility(v ? "VISIBLE" : "HIDDEN")
                }
                trackColor={{ false: colors.inputBorder, true: colors.primary }}
              />
            </View>
          )}

          <Text style={[styles.note, { color: colors.textTertiary }]}>
            The post disappears from feed after 72h
          </Text>
          <Text style={[styles.note, { color: colors.textTertiary }]}>
            Still visible on your profile
          </Text>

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
  emotionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  emotionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  emotionChipText: {
    fontSize: 13,
    fontWeight: "500",
  },
  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  visibilityLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: "auto",
    paddingBottom: 16,
  },
  note: {
    fontSize: 12,
    fontWeight: "500",
  },
});
