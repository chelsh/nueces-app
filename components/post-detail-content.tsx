import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";

import { Menu, Portal } from "react-native-paper";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";

interface Comment {
  id: number;
  content: string;
  user: {
    id: number;
    username: string;
  };
  childrenComments: Comment[];
  _count: {
    commentLikes: number;
  };
  createdAt: string;
}

interface PostDetail {
  id: number;
  title: string;
  content: string;
  user: {
    id: number;
    username: string;
  };
  comments: Comment[];
  _count: {
    likes: number;
    comments: number;
  };
  isLiked: boolean;
  createdAt: string;
}

const fetchPostDetail = async (postId: string): Promise<PostDetail> => {
  const { data } = await api.get(`/posts/${postId}`);
  return data;
};

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

interface CommentItemProps {
  comment: Comment;
}

function CommentItem({ comment }: CommentItemProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.commentContainer, { backgroundColor: colors.card }]}>
      <View style={styles.commentHeader}>
        <View style={styles.commentUserInfo}>
          <Ionicons
            name="person-circle-outline"
            size={20}
            color={colors.textTertiary}
          />
          <Text
            style={[styles.commentUsername, { color: colors.textTertiary }]}
          >
            @{comment.user.username}
          </Text>
        </View>
        <Text style={[styles.commentTime, { color: colors.placeholder }]}>
          {formatTime(comment.createdAt)}
        </Text>
      </View>
      <Text style={[styles.commentContent, { color: colors.textSecondary }]}>
        {comment.content}
      </Text>

      {comment.childrenComments.map((reply) => (
        <View
          key={reply.id}
          style={[
            styles.replyContainer,
            { borderLeftColor: colors.inputBorder },
          ]}
        >
          <View style={styles.commentHeader}>
            <View style={styles.commentUserInfo}>
              <Ionicons
                name="person-circle-outline"
                size={18}
                color={colors.textTertiary}
              />
              <Text
                style={[styles.commentUsername, { color: colors.textTertiary }]}
              >
                @{reply.user.username}
              </Text>
            </View>
            <Text style={[styles.commentTime, { color: colors.placeholder }]}>
              {formatTime(reply.createdAt)}
            </Text>
          </View>
          <Text
            style={[styles.commentContent, { color: colors.textSecondary }]}
          >
            {reply.content}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface PostDetailContentProps {
  postId: string;
  onBack?: () => void;
}

export function PostDetailContent({ postId, onBack }: PostDetailContentProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [comment, setComment] = useState("");
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const subShow = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const subHide = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);
  const [menuVisible, setMenuVisible] = useState(false);
  const queryClient = useQueryClient();

  const { data: post, isLoading } = useQuery({
    queryKey: ["post", postId],
    queryFn: () => fetchPostDetail(postId!),
    enabled: !!postId,
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/posts/${postId}/like`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["likedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["commentedPosts"] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      await api.post(`/posts/${postId}/comments`, { content });
    },
    onSuccess: () => {
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["likedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["commentedPosts"] });
    },
  });

  const createChatMutation = useMutation({
    mutationFn: async (data: {
      otherUserId: number;
      otherUsername: string;
    }) => {
      const response = await api.post("/chats", {
        otherUserId: data.otherUserId,
      });
      return { ...response.data, otherUsername: data.otherUsername };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });

      router.navigate("/(tabs)/chat");

      setTimeout(() => {
        router.push({
          pathname: `/(tabs)/chat/${data.id}` as any,
          params: { otherUsername: data.otherUsername },
        });
      }, 50);
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to create chat",
      );
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["likedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["commentedPosts"] });
      if (onBack) onBack();
      else router.back();
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to delete post",
      );
    },
  });

  const isMyPost = !!(post && user && post.user.id === user.id);

  if (isLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <Text style={{ color: colors.textSecondary }}>Post not found</Text>
      </View>
    );
  }

  const handleLike = () => {
    likeMutation.mutate();
  };

  const handleComment = () => {
    if (comment.trim()) {
      commentMutation.mutate(comment.trim());
    }
  };

  const handleStartChat = () => {
    if (!post) return;
    createChatMutation.mutate({
      otherUserId: post.user.id,
      otherUsername: post.user.username,
    });
  };

  return (
    <Modal transparent={false}>
      <View
        style={[styles.detailOverlay, { backgroundColor: colors.background }]}
      >
        <Portal.Host>
          <KeyboardAvoidingView
            style={[{ backgroundColor: colors.background }, styles.container]}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
             <View style={styles.overlayHeader}>
              <TouchableOpacity onPress={() => onBack?.()}>
                <Ionicons
                  name="chevron-back"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
              {isMyPost && (
                <Menu
                  visible={menuVisible}
                  onDismiss={() => setMenuVisible(false)}
                  anchor={
                    <TouchableOpacity
                      onPress={() => {
                        setMenuVisible(true);
                      }}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={24}
                        color={colors.primary}
                      />
                    </TouchableOpacity>
                  }
                  anchorPosition="bottom"
                  contentStyle={{
                    backgroundColor: colors.surface,
                    borderRadius: 13,
                    minWidth: 150,
                  }}
                >
                  <Menu.Item
                    onPress={() => {
                      setMenuVisible(false);
                      Alert.alert(
                        "Delete Post",
                        "Are you sure you want to delete this post?",
                        [
                          {
                            text: "Cancel",
                            style: "cancel",
                          },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => deletePostMutation.mutate(),
                          },
                        ],
                      );
                    }}
                    title="Delete Post"
                    titleStyle={{ fontSize: 15, color: colors.textSecondary }}
                    style={{ minHeight: 40, height: 40 }}
                  />
                </Menu>
              )}
            </View>

            <ScrollView style={styles.scrollView}>
              <View
                style={[
                  styles.postContainer,
                  { borderBottomColor: colors.borderLight },
                ]}
              >
                <View style={styles.header}>
                  <View style={styles.userInfo}>
                    <Ionicons
                      name="person-circle-outline"
                      size={24}
                      color={colors.textTertiary}
                    />
                    <Text
                      style={[styles.username, { color: colors.textTertiary }]}
                    >
                      @{post.user.username}
                    </Text>
                    {user && user.id !== post.user.id && (
                      <TouchableOpacity
                        onPress={handleStartChat}
                        disabled={createChatMutation.isPending}
                        style={styles.chatButton}
                      >
                        {createChatMutation.isPending ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.primary}
                          />
                        ) : (
                          <Ionicons
                            name="chatbubbles-outline"
                            size={18}
                            color={colors.primary}
                          />
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text
                    style={[styles.postTime, { color: colors.placeholder }]}
                  >
                    {formatTime(post.createdAt)}
                  </Text>
                </View>

                <Text style={[styles.title, { color: colors.text }]}>
                  {post.title}
                </Text>
                <Text style={[styles.content, { color: colors.textSecondary }]}>
                  {post.content}
                </Text>

                <View
                  style={[styles.actions, { borderTopColor: colors.border }]}
                >
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleLike}
                  >
                    <Ionicons
                      name={post.isLiked ? "heart" : "heart-outline"}
                      size={24}
                      color={post.isLiked ? colors.danger : colors.textTertiary}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        { color: colors.textTertiary },
                      ]}
                    >
                      {post._count.likes}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.actionButton}>
                    <Ionicons
                      name="chatbubble-outline"
                      size={24}
                      color={colors.textTertiary}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        { color: colors.textTertiary },
                      ]}
                    >
                      {post._count.comments}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.commentsSection}>
                <Text style={[styles.commentsTitle, { color: colors.text }]}>
                  Comments ({post.comments.length})
                </Text>
                {post.comments.map((comment) => (
                  <CommentItem key={comment.id} comment={comment} />
                ))}
              </View>
            </ScrollView>

            <View
              style={[
                styles.inputContainer,
                {
                  borderTopColor: colors.border,
                  paddingBottom: keyboardVisible ? 12 : 12 + insets.bottom,
                },
              ]}
            >
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.inputBorder,
                    backgroundColor: colors.input,
                    color: colors.text,
                  },
                ]}
                placeholder="Write a comment..."
                placeholderTextColor={colors.placeholder}
                value={comment}
                onChangeText={setComment}
                multiline
              />
              <Button
                title="Send"
                onPress={handleComment}
                loading={commentMutation.isPending}
                disabled={!comment.trim()}
                size="small"
              />
            </View>
          </KeyboardAvoidingView>
        </Portal.Host>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  detailOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
  },
  container: {
    flex: 1,
    paddingTop: 55,
  },
  overlayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  postContainer: {
    padding: 16,
    borderBottomWidth: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  username: {
    fontSize: 16,
    fontWeight: "600",
  },
  chatButton: {
    padding: 4,
  },
  postTime: {
    fontSize: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  actions: {
    flexDirection: "row",
    gap: 24,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionText: {
    fontSize: 16,
  },
  commentsSection: {
    padding: 16,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  commentContainer: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
  },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  commentUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: "600",
  },
  commentTime: {
    fontSize: 12,
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
  },
  replyContainer: {
    marginLeft: 20,
    marginTop: 12,
    paddingLeft: 12,
    borderLeftWidth: 2,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    borderTopWidth: 1,
    gap: 8,
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
});
