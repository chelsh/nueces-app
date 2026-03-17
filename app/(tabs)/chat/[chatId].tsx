import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { Button } from "@/components/ui/button";

interface Message {
  id: number;
  content: string;
  user: {
    id: number;
    username: string;
  };
  createdAt: string;
}

interface ChatRoom {
  id: number;
  users: {
    id: number;
    username: string;
  }[];
}

const fetchChatRoom = async (chatId: string): Promise<ChatRoom> => {
  const { data } = await api.get(`/chats/${chatId}`);
  return data;
};

interface MessagesResponse {
  messages: Message[];
  otherUserLastReadMessageId: number | null;
}

const fetchMessages = async (
  chatId: string,
): Promise<MessagesResponse> => {
  const { data } = await api.get<MessagesResponse>(`/chats/${chatId}/messages`);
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

export default function ChatRoomScreen() {
  const { chatId, otherUsername } = useLocalSearchParams<{
    chatId: string;
    otherUsername?: string;
  }>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [message, setMessage] = useState("");
  const flatListRef = useRef<FlatList>(null);
  const queryClient = useQueryClient();

  // params로 받은 username이 있으면 즉시 설정
  useLayoutEffect(() => {
    if (otherUsername) {
      navigation.setOptions({
        title: `@${otherUsername}`,
      });
    }
  }, [otherUsername, navigation]);

  const { data: chatRoom } = useQuery({
    queryKey: ["chatRoom", chatId],
    queryFn: () => fetchChatRoom(chatId!),
    enabled: !!chatId,
  });

  // chatRoom 데이터로부터 상대방 username 업데이트 (fallback)
  useEffect(() => {
    if (chatRoom && user && !otherUsername) {
      const otherUser = chatRoom.users.find((u) => u.id !== user.id);
      if (otherUser) {
        navigation.setOptions({
          title: `@${otherUser.username}`,
        });
      }
    }
  }, [chatRoom, user, otherUsername, navigation]);

  const { data: messagesData, isLoading } = useQuery({
    queryKey: ["messages", chatId],
    queryFn: async () => {
      const result = await fetchMessages(chatId!);
      console.log(`✓ Messages loaded for chat ${chatId}:`, result.messages.length);
      return result;
    },
    enabled: !!chatId,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  const messages = messagesData?.messages ?? [];
  const otherUserLastReadMessageId =
    messagesData?.otherUserLastReadMessageId ?? null;

  // 내 메시지 중 "Read"는 상대가 읽은 가장 마지막 것에만, "Unread"는 읽지 않은 가장 마지막 것에만 표시
  const { lastReadMessageIdAmongMine, lastUnreadMessageIdAmongMine } = useMemo(() => {
    const myIds = messages
      .filter((m) => m.user.id === user?.id)
      .map((m) => m.id);
    if (myIds.length === 0)
      return {
        lastReadMessageIdAmongMine: null as number | null,
        lastUnreadMessageIdAmongMine: null as number | null,
      };
    const readIds =
      otherUserLastReadMessageId != null
        ? myIds.filter((id) => id <= otherUserLastReadMessageId)
        : [];
    const unreadIds =
      otherUserLastReadMessageId != null
        ? myIds.filter((id) => id > otherUserLastReadMessageId)
        : myIds;
    return {
      lastReadMessageIdAmongMine:
        readIds.length > 0 ? Math.max(...readIds) : null,
      lastUnreadMessageIdAmongMine:
        unreadIds.length > 0 ? Math.max(...unreadIds) : null,
    };
  }, [messages, otherUserLastReadMessageId, user?.id]);

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      console.log(`→ Sending message to chat ${chatId}:`, content);
      const response = await api.post(`/chats/${chatId}/messages`, { content });
      console.log("✓ Message sent:", response.data);
      return response.data;
    },
    onSuccess: () => {
      setMessage("");
      console.log("→ Refreshing messages...");
      queryClient.invalidateQueries({ queryKey: ["messages", chatId] });
    },
  });

  const handleSend = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  // 새 메시지가 추가되면 스크롤 아래로
  useEffect(() => {
    const list = messagesData?.messages ?? [];
    if (list.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messagesData]);

  if (isLoading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const otherUser = chatRoom?.users.find((u) => u.id !== user?.id);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <FlatList
        ref={flatListRef}
        data={messages || []}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.messagesList}
        renderItem={({ item, index }) => {
          const isMyMessage = item.user.id === user?.id;
          const isFirstInStreak =
            index === 0 ||
            (messages && messages[index - 1].user.id !== item.user.id);
          const showUsername = !isMyMessage && isFirstInStreak;
          return (
            <View
              style={[
                styles.messageWrapper,
                isMyMessage
                  ? styles.myMessageWrapper
                  : styles.otherMessageWrapper,
              ]}
            >
              {showUsername && (
                <Text style={[styles.messageUsername, { color: colors.textTertiary }]}>
                  @{item.user.username}
                </Text>
              )}
              <View style={styles.messageContainer}>
                {isMyMessage && (
                  <Text style={[styles.messageTime, { color: colors.textTertiary }]}>
                    {formatTime(item.createdAt)}
                  </Text>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    isMyMessage 
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.card },
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      { color: isMyMessage ? "#fff" : colors.text },
                    ]}
                  >
                    {item.content}
                  </Text>
                </View>
                {!isMyMessage && (
                  <Text style={[styles.messageTime, { color: colors.textTertiary }]}>
                    {formatTime(item.createdAt)}
                  </Text>
                )}
              </View>
              {isMyMessage &&
                (item.id === lastReadMessageIdAmongMine ||
                  item.id === lastUnreadMessageIdAmongMine) && (
                  <Text
                    style={[
                      styles.readStatus,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {item.id === lastReadMessageIdAmongMine
                      ? "Read"
                      : "Unread"}
                  </Text>
                )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.text }]}>No messages yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Start chatting with @{otherUser?.username}
            </Text>
          </View>
        }
      />

      <View style={[styles.inputContainer, { 
        backgroundColor: colors.surface, 
        borderTopColor: colors.border 
      }]}>
        <TextInput
          style={[styles.input, {
            borderColor: colors.inputBorder,
            backgroundColor: colors.input,
            color: colors.text,
          }]}
          placeholder="Type a message..."
          placeholderTextColor={colors.placeholder}
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={1000}
        />
        <Button
          title="Send"
          onPress={handleSend}
          loading={sendMessageMutation.isPending}
          disabled={!message.trim()}
          size="small"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  messageWrapper: {
    marginBottom:4,
    maxWidth: "80%",
  },
  myMessageWrapper: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  otherMessageWrapper: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  messageUsername: {
    fontSize: 12,
    marginBottom: 4,
    marginLeft: 8,
  },
  messageContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 16,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    marginBottom: 2,
  },
  readStatus: {
    fontSize: 11,
    marginTop: 2,
    marginLeft: 8,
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
  },
});
