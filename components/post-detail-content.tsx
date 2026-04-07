import React, { useState, useEffect, useRef } from "react";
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
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { Menu, Portal } from "react-native-paper";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { postFormatTime } from "@/lib/formatTime";
import { emotionColors } from "@/constants/colors";
import JellyIcon from "@/assets/icons/jellyIcon";
import type { Comment, PostDetail } from "@/types/post";

const fetchPostDetail = async (postId: string): Promise<PostDetail> => {
  const { data } = await api.get(`/posts/${postId}`);
  return data;
};

const REPORT_REASONS = [
  "Spam",
  "Harassment or Bullying",
  "Inappropriate Content",
  "Violence or Threats",
  "Other",
];

function showReportMenu(onSelect: (reason: string) => void) {
  Alert.alert("Report", "Why are you reporting this?", [
    ...REPORT_REASONS.map((reason) => ({
      text: reason,
      onPress: () => onSelect(reason),
    })),
    { text: "Cancel", style: "cancel" as const },
  ]);
}

interface CommentItemProps {
  comment: Comment;
  currentUserId?: number;
  onStartChat?: (userId: number, username: string) => void;
  onReply?: (commentId: number, username: string) => void;
  onBlockUser?: (userId: number, username: string) => void;
  onDeleteComment?: (commentId: number) => void;
}

function CommentItem({
  comment,
  currentUserId,
  onStartChat,
  onReply,
  onBlockUser,
  onDeleteComment,
}: CommentItemProps) {
  const { colors } = useTheme();
  const [menuVisible, setMenuVisible] = useState<number | null>(null);

  const handleDeleteComment = (commentId: number) => {
    setMenuVisible(null);
    Alert.alert("Delete Comment", "Are you sure you want to delete this comment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => onDeleteComment?.(commentId),
      },
    ]);
  };

  return (
    <View style={[styles.commentContainer, { backgroundColor: colors.card }]}>
      <View style={styles.commentHeader}>
        <View style={styles.commentUserInfo}>
          <Image
            source={require("@/assets/images/profile.png")}
            style={{ width: 20, height: 20, borderRadius: 10 }}
          />
          <Text
            style={[styles.commentUsername, { color: colors.textTertiary }]}
          >
            @{comment.user.username}
          </Text>
          {currentUserId != null &&
            comment.user.id !== currentUserId &&
            onStartChat && (
              <TouchableOpacity
                onPress={() =>
                  onStartChat(comment.user.id, comment.user.username)
                }
                style={styles.chatButton}
              >
                <Ionicons
                  name="chatbubbles-outline"
                  size={16}
                  color={colors.primary}
                />
              </TouchableOpacity>
            )}
        </View>
        <View style={styles.commentHeaderRight}>
          {onReply && (
            <TouchableOpacity
              onPress={() => onReply(comment.id, comment.user.username)}
              style={styles.replyButton}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={16}
                color={colors.textTertiary}
              />
            </TouchableOpacity>
          )}
          {currentUserId != null && comment.user.id === currentUserId && onDeleteComment && !comment.deletedAt && (
            <Menu
              visible={menuVisible === comment.id}
              onDismiss={() => setMenuVisible(null)}
              anchor={
                <TouchableOpacity
                  onPress={() => setMenuVisible(comment.id)}
                  style={styles.replyButton}
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={16}
                    color={colors.textTertiary}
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
                onPress={() => handleDeleteComment(comment.id)}
                title="Delete Comment"
                titleStyle={{ fontSize: 15, color: "#FF3B30" }}
                style={{ minHeight: 40, height: 40 }}
              />
            </Menu>
          )}
          {currentUserId != null &&
            comment.user.id !== currentUserId &&
            onBlockUser && (
              <Menu
                visible={menuVisible === comment.id}
                onDismiss={() => setMenuVisible(null)}
                anchor={
                  <TouchableOpacity
                    onPress={() => setMenuVisible(comment.id)}
                    style={styles.replyButton}
                  >
                    <Ionicons
                      name="ellipsis-horizontal"
                      size={16}
                      color={colors.textTertiary}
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
                    setMenuVisible(null);
                    onBlockUser(comment.user.id, comment.user.username);
                  }}
                  title="Block User"
                  titleStyle={{ fontSize: 15, color: "#FF3B30" }}
                  style={{ minHeight: 40, height: 40 }}
                />
              </Menu>
            )}
          <Text style={[styles.commentTime, { color: colors.placeholder }]}>
            {postFormatTime(comment.createdAt)}
          </Text>
        </View>
      </View>
      <Text style={[styles.commentContent, { color: comment.deletedAt ? colors.placeholder : colors.textSecondary }]}>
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
              <Image
                source={require("@/assets/images/profile.png")}
                style={{ width: 18, height: 18, borderRadius: 9 }}
              />
              <Text
                style={[styles.commentUsername, { color: colors.textTertiary }]}
              >
                @{reply.user.username}
              </Text>
              {currentUserId != null &&
                reply.user.id !== currentUserId &&
                onStartChat && (
                  <TouchableOpacity
                    onPress={() =>
                      onStartChat(reply.user.id, reply.user.username)
                    }
                    style={styles.chatButton}
                  >
                    <Ionicons
                      name="chatbubbles-outline"
                      size={14}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                )}
            </View>
            <View style={styles.commentHeaderRight}>
              {currentUserId != null && reply.user.id === currentUserId && onDeleteComment && !reply.deletedAt && (
                <Menu
                  visible={menuVisible === reply.id}
                  onDismiss={() => setMenuVisible(null)}
                  anchor={
                    <TouchableOpacity
                      onPress={() => setMenuVisible(reply.id)}
                      style={styles.replyButton}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={14}
                        color={colors.textTertiary}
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
                    onPress={() => handleDeleteComment(reply.id)}
                    title="Delete Comment"
                    titleStyle={{ fontSize: 15, color: "#FF3B30" }}
                    style={{ minHeight: 40, height: 40 }}
                  />
                </Menu>
              )}
              {currentUserId != null &&
                reply.user.id !== currentUserId &&
                onBlockUser && (
                  <Menu
                    visible={menuVisible === reply.id}
                    onDismiss={() => setMenuVisible(null)}
                    anchor={
                      <TouchableOpacity
                        onPress={() => setMenuVisible(reply.id)}
                        style={styles.replyButton}
                      >
                        <Ionicons
                          name="ellipsis-horizontal"
                          size={14}
                          color={colors.textTertiary}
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
                        setMenuVisible(null);
                        onBlockUser(reply.user.id, reply.user.username);
                      }}
                      title="Block User"
                      titleStyle={{ fontSize: 15, color: "#FF3B30" }}
                      style={{ minHeight: 40, height: 40 }}
                    />
                  </Menu>
                )}
              <Text
                style={[styles.commentTime, { color: colors.placeholder }]}
              >
                {postFormatTime(reply.createdAt)}
              </Text>
            </View>
          </View>
          <Text
            style={[styles.commentContent, { color: reply.deletedAt ? colors.placeholder : colors.textSecondary }]}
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
  onDismissAll?: () => void;
}

export function PostDetailContent({
  postId,
  onBack,
  onDismissAll,
}: PostDetailContentProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [comment, setComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<{
    commentId: number;
    username: string;
  } | null>(null);
  const commentInputRef = useRef<TextInput>(null);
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
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["post", postId] });
      const previous = queryClient.getQueryData<PostDetail>(["post", postId]);
      if (previous) {
        queryClient.setQueryData<PostDetail>(["post", postId], {
          ...previous,
          isLiked: !previous.isLiked,
          _count: {
            ...previous._count,
            likes: previous.isLiked
              ? previous._count.likes - 1
              : previous._count.likes + 1,
          },
        });
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["post", postId], context.previous);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["likedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["commentedPosts"] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (data: { content: string; parentCommentId?: number }) => {
      await api.post(`/posts/${postId}/comments`, data);
    },
    onSuccess: () => {
      setComment("");
      setReplyingTo(null);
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
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ["chatRooms"] });
      const previous = queryClient.getQueryData(["chatRooms"]);

      queryClient.setQueryData<InfiniteData<{ id: number; users: { id: number; username: string }[]; chatMessages: any[]; updatedAt: string }[]>>(
        ["chatRooms"],
        (old) => {
          const tempRoom = {
            id: -Date.now(),
            users: [
              ...(user ? [{ id: user.id, username: user.username }] : []),
              { id: data.otherUserId, username: data.otherUsername },
            ],
            chatMessages: [],
            updatedAt: new Date().toISOString(),
          };
          if (!old) {
            return { pages: [[tempRoom]], pageParams: [undefined] };
          }
          return {
            ...old,
            pages: [
              [tempRoom, ...(old.pages[0] ?? [])],
              ...old.pages.slice(1),
            ],
          };
        },
      );

      return { previous };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });

      onDismissAll?.();

      router.navigate("/(tabs)/chat");

      setTimeout(() => {
        router.push({
          pathname: `/(tabs)/chat/${data.id}` as any,
          params: { otherUsername: data.otherUsername },
        });
      }, 50);
    },
    onError: (error: any, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["chatRooms"], context.previous);
      }
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to create chat",
      );
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: number) => {
      await api.delete(`/posts/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to delete comment",
      );
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recentPosts"] });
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

  const reportPostMutation = useMutation({
    mutationFn: async (reason: string) => {
      await api.post(`/posts/${postId}/report`, { reason });
    },
    onSuccess: () => {
      Alert.alert(
        "Reported",
        "Thank you for your report. We will review this post.",
      );
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to report post",
      );
    },
  });

  const blockUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      await api.post(`/users/${userId}/block`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recentPosts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["likedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["commentedPosts"] });
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
      queryClient.invalidateQueries({ queryKey: ["blockedUsers"] });
      Alert.alert("Blocked", "This user has been blocked.", [
        {
          text: "OK",
          onPress: () => {
            if (onBack) onBack();
            else router.back();
          },
        },
      ]);
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to block user",
      );
    },
  });

  const handleReportPost = () => {
    setMenuVisible(false);
    showReportMenu((reason) => {
      reportPostMutation.mutate(reason);
    });
  };

  const handleBlockUser = (userId: number, username: string) => {
    setMenuVisible(false);
    Alert.alert(
      "Block User",
      `Are you sure you want to block @${username}? You will no longer see their posts or messages.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: () => blockUserMutation.mutate(userId),
        },
      ],
    );
  };

  const isMyPost = !!(post && user && post.user.id === user.id);

  if (isLoading) {
    return (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.loadingOverlay}>
        <Text style={{ color: colors.textSecondary }}>Post not found</Text>
      </View>
    );
  }

  const handleLike = () => {
    likeMutation.mutate();
  };

  const handleComment = () => {
    if (comment.trim()) {
      commentMutation.mutate({
        content: comment.trim(),
        ...(replyingTo ? { parentCommentId: replyingTo.commentId } : {}),
      });
    }
  };

  const handleReply = (commentId: number, username: string) => {
    setReplyingTo({ commentId, username });
    commentInputRef.current?.focus();
  };

  const handleStartChat = () => {
    if (!post) return;
    handleStartChatWith(post.user.id, post.user.username);
  };

  const handleStartChatWith = (otherUserId: number, otherUsername: string) => {
    createChatMutation.mutate({ otherUserId, otherUsername });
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
              {post && (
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
                  {isMyPost ? (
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
                  ) : (
                    <>
                      <Menu.Item
                        onPress={handleReportPost}
                        title="Report Post"
                        leadingIcon="flag-outline"
                        titleStyle={{
                          fontSize: 15,
                          color: colors.textSecondary,
                        }}
                        style={{ minHeight: 40, height: 40 }}
                      />
                      <Menu.Item
                        onPress={() =>
                          handleBlockUser(post.user.id, post.user.username)
                        }
                        title="Block User"
                        leadingIcon="close-circle-outline"
                        titleStyle={{ fontSize: 15, color: "#FF3B30" }}
                        style={{ minHeight: 40, height: 40 }}
                      />
                    </>
                  )}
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
                    <Image
                      source={require("@/assets/images/profile.png")}
                      style={{ width: 24, height: 24, borderRadius: 12 }}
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
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    {post.emotion && (
                      <JellyIcon
                        color={emotionColors[post.emotion]}
                        size={18}
                        fill={emotionColors[post.emotion]}
                      />
                    )}
                    <Text
                      style={[styles.postTime, { color: colors.placeholder }]}
                    >
                      {postFormatTime(post.createdAt)}
                    </Text>
                  </View>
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
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    currentUserId={user?.id}
                    onStartChat={handleStartChatWith}
                    onReply={handleReply}
                    onBlockUser={handleBlockUser}
                    onDeleteComment={(commentId) => deleteCommentMutation.mutate(commentId)}
                  />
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
              {replyingTo && (
                <View
                  style={[
                    styles.replyingToBar,
                    { backgroundColor: colors.card },
                  ]}
                >
                  <Text
                    style={[
                      styles.replyingToText,
                      { color: colors.textTertiary },
                    ]}
                  >
                    Replying to @{replyingTo.username}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setReplyingTo(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="close"
                      size={16}
                      color={colors.textTertiary}
                    />
                  </TouchableOpacity>
                </View>
              )}
              <View style={styles.inputRow}>
                <TextInput
                  ref={commentInputRef}
                  style={[
                    styles.input,
                    {
                      borderColor: colors.inputBorder,
                      backgroundColor: colors.input,
                      color: colors.text,
                    },
                  ]}
                  placeholder={
                    replyingTo
                      ? `Replying to @${replyingTo.username}`
                      : "Write a comment..."
                  }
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
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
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
  emotionBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 12,
  },
  emotionText: {
    fontSize: 13,
    fontWeight: "500",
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
    padding: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
  commentHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  replyButton: {
    padding: 4,
  },
  replyingToBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  replyingToText: {
    fontSize: 12,
    fontWeight: "500",
  },
});
