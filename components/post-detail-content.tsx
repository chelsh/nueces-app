import React, { useState, useLayoutEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Menu } from "react-native-paper";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";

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

function CommentItem({ comment }: { comment: Comment }) {
  return (
    <View style={styles.commentContainer}>
      <View style={styles.commentHeader}>
        <View style={styles.commentUserInfo}>
          <Ionicons name="person-circle-outline" size={20} color="#666" />
          <Text style={styles.commentUsername}>@{comment.user.username}</Text>
        </View>
        <Text style={styles.commentTime}>{formatTime(comment.createdAt)}</Text>
      </View>
      <Text style={styles.commentContent}>{comment.content}</Text>

      {comment.childrenComments.map((reply) => (
        <View key={reply.id} style={styles.replyContainer}>
          <View style={styles.commentHeader}>
            <View style={styles.commentUserInfo}>
              <Ionicons name="person-circle-outline" size={18} color="#666" />
              <Text style={styles.commentUsername}>@{reply.user.username}</Text>
            </View>
            <Text style={styles.commentTime}>
              {formatTime(reply.createdAt)}
            </Text>
          </View>
          <Text style={styles.commentContent}>{reply.content}</Text>
        </View>
      ))}
    </View>
  );
}

interface PostDetailContentProps {
  postId: string;
}

export function PostDetailContent({ postId }: PostDetailContentProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const { user } = useAuth();
  const [comment, setComment] = useState("");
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
      router.back();
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to delete post",
      );
    },
  });

  useLayoutEffect(() => {
    if (post && user && post.user.id === user.id) {
      navigation.setOptions({
        headerRight: () => (
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <TouchableOpacity onPress={() => setMenuVisible(true)}>
                <Ionicons
                  name="ellipsis-horizontal"
                  size={24}
                  color="#007AFF"
                  style={{ marginRight: 16 }}
                />
              </TouchableOpacity>
            }
            anchorPosition="bottom"
            contentStyle={{
              backgroundColor: "#fff",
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
              titleStyle={{ fontSize: 15 }}
              style={{ minHeight: 40, height: 40 }}
            />
          </Menu>
        ),
      });
    }
  }, [navigation, post, user, menuVisible, deletePostMutation]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.centerContainer}>
        <Text>Post not found</Text>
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <ScrollView style={styles.scrollView}>
        <View style={styles.postContainer}>
          <View style={styles.header}>
            <View style={styles.userInfo}>
              <Ionicons name="person-circle-outline" size={24} color="#666" />
              <Text style={styles.username}>@{post.user.username}</Text>
              {user && user.id !== post.user.id && (
                <TouchableOpacity
                  onPress={handleStartChat}
                  disabled={createChatMutation.isPending}
                  style={styles.chatButton}
                >
                  {createChatMutation.isPending ? (
                    <ActivityIndicator size="small" color="#007AFF" />
                  ) : (
                    <Ionicons
                      name="chatbubbles-outline"
                      size={18}
                      color="#007AFF"
                    />
                  )}
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.postTime}>{formatTime(post.createdAt)}</Text>
          </View>

          <Text style={styles.title}>{post.title}</Text>
          <Text style={styles.content}>{post.content}</Text>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
              <Ionicons
                name={post.isLiked ? "heart" : "heart-outline"}
                size={24}
                color={post.isLiked ? "#ff4757" : "#666"}
              />
              <Text style={styles.actionText}>{post._count.likes}</Text>
            </TouchableOpacity>

            <View style={styles.actionButton}>
              <Ionicons name="chatbubble-outline" size={24} color="#666" />
              <Text style={styles.actionText}>{post._count.comments}</Text>
            </View>
          </View>
        </View>

        <View style={styles.commentsSection}>
          <Text style={styles.commentsTitle}>
            Comments ({post.comments.length})
          </Text>
          {post.comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </View>
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Write a comment..."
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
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
    borderBottomColor: "#f5f5f5",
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
    color: "#666",
  },
  chatButton: {
    padding: 4,
    marginLeft: 4,
  },
  postTime: {
    fontSize: 14,
    color: "#999",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#000",
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    color: "#333",
    marginBottom: 16,
  },
  actions: {
    flexDirection: "row",
    gap: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionText: {
    fontSize: 16,
    color: "#666",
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
    backgroundColor: "#f9f9f9",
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
    color: "#666",
  },
  commentTime: {
    fontSize: 12,
    color: "#999",
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
    color: "#333",
  },
  replyContainer: {
    marginLeft: 20,
    marginTop: 12,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: "#ddd",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    gap: 8,
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
});
