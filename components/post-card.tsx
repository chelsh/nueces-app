import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/contexts/theme-context";
import { postFormatTime } from "@/lib/formatTime";
import { EMOTION_LABELS } from "@/constants/emotion";
import { emotionColors } from "@/constants/colors";
import JellyIcon from "@/assets/icons/jellyIcon";
import type { Emotion } from "@/types/post";

interface PostCardProps {
  id: number;
  title: string;
  content: string;
  username: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  emotion?: Emotion | null;
  onPress?: () => void;
}

export function PostCard({
  id,
  title,
  content,
  username,
  likesCount,
  commentsCount,
  createdAt,
  emotion,
  onPress,
}: PostCardProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
      onPress={onPress}
    >
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Ionicons
            name="person-circle-outline"
            size={20}
            color={colors.textTertiary}
          />
          <Text style={[styles.username, { color: colors.textTertiary }]}>
            @{username}
          </Text>
        </View>
        <Text style={[styles.time, { color: colors.placeholder }]}>
          {postFormatTime(createdAt)}
        </Text>
      </View>

      {emotion && (
        <View style={[styles.emotionBadge, { backgroundColor: colors.card }]}>
          <JellyIcon color={emotionColors[emotion]} size={16} fill={emotionColors[emotion]} />
          <Text style={[styles.emotionText, { color: emotionColors[emotion] }]}>
            {EMOTION_LABELS[emotion].label}
          </Text>
        </View>
      )}
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text
        style={[styles.content, { color: colors.textSecondary }]}
        numberOfLines={3}
      >
        {content}
      </Text>

      <View style={styles.footer}>
        <View style={styles.stat}>
          <Ionicons
            name="heart-outline"
            size={18}
            color={colors.textTertiary}
          />
          <Text style={[styles.statText, { color: colors.textTertiary }]}>
            {likesCount}
          </Text>
        </View>
        <View style={styles.stat}>
          <Ionicons
            name="chatbubble-outline"
            size={18}
            color={colors.textTertiary}
          />
          <Text style={[styles.statText, { color: colors.textTertiary }]}>
            {commentsCount}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderBottomWidth: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  username: {
    fontSize: 14,
    fontWeight: "500",
  },
  time: {
    fontSize: 12,
  },
  emotionBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  emotionText: {
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: "row",
    gap: 20,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 14,
  },
});
