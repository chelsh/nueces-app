import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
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

const fetchMessages = async (chatId: string): Promise<Message[]> => {
  const { data } = await api.get(`/chats/${chatId}/messages`);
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

  const { data: messages, isLoading } = useQuery({
    queryKey: ["messages", chatId],
    queryFn: async () => {
      const result = await fetchMessages(chatId!);
      console.log(`✓ Messages loaded for chat ${chatId}:`, result.length);
      return result;
    },
    enabled: !!chatId,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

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
    if (messages && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const otherUser = chatRoom?.users.find((u) => u.id !== user?.id);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <FlatList
        ref={flatListRef}
        data={messages || []}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.messagesList}
        renderItem={({ item }) => {
          const isMyMessage = item.user.id === user?.id;
          return (
            <View
              style={[
                styles.messageWrapper,
                isMyMessage
                  ? styles.myMessageWrapper
                  : styles.otherMessageWrapper,
              ]}
            >
              {!isMyMessage && (
                <Text style={styles.messageUsername}>
                  @{item.user.username}
                </Text>
              )}
              <View style={styles.messageContainer}>
                {isMyMessage && (
                  <Text style={styles.messageTime}>
                    {formatTime(item.createdAt)}
                  </Text>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    isMyMessage ? styles.myBubble : styles.otherBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      isMyMessage ? styles.myText : styles.otherText,
                    ]}
                  >
                    {item.content}
                  </Text>
                </View>
                {!isMyMessage && (
                  <Text style={styles.messageTime}>
                    {formatTime(item.createdAt)}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySubtext}>
              Start chatting with @{otherUser?.username}
            </Text>
          </View>
        }
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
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
    backgroundColor: "#f5f5f5",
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
    marginBottom: 12,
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
    color: "#666",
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
  myBubble: {
    backgroundColor: "#007AFF",
  },
  otherBubble: {
    backgroundColor: "#fff",
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  myText: {
    color: "#fff",
  },
  otherText: {
    color: "#000",
  },
  messageTime: {
    fontSize: 11,
    color: "#999",
    marginBottom: 2,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#fff",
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
    backgroundColor: "#f9f9f9",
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
    color: "#666",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 8,
  },
});
