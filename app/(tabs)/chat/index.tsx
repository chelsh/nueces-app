import React, { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { connectChatSocket } from "@/lib/chatSocket";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";

interface ChatRoom {
  id: number;
  users: {
    id: number;
    username: string;
  }[];
  chatMessages: {
    id: number;
    content: string;
    user: {
      id: number;
      username: string;
    };
    createdAt: string;
  }[];
  updatedAt: string;
  hasUnread?: boolean;
}

const fetchChatRooms = async ({ pageParam }: { pageParam?: number }) => {
  const { data } = await api.get<ChatRoom[]>("/chats", {
    params: { lastId: pageParam },
  });
  return data;
};

function formatLastMessageTime(createdAt: string): string {
  const d = new Date(createdAt);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function ChatListScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    let cleanup: (() => void) | null = null;
    connectChatSocket()
      .then((socket) => {
        const onChatUpdated = () => {
          queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
        };
        socket.on("chat_updated", onChatUpdated);
        cleanup = () => socket.off("chat_updated", onChatUpdated);
      })
      .catch(() => {});
    return () => {
      cleanup?.();
    };
  }, [user, queryClient]);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ["chatRooms"],
      queryFn: fetchChatRooms,
      getNextPageParam: (lastPage) => {
        if (lastPage.length === 0) return undefined;
        return lastPage[lastPage.length - 1]?.id;
      },
      initialPageParam: undefined,
    });

  const chatRooms = data?.pages.flat() ?? [];

  if (isLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (chatRooms.length === 0) {
    return (
      <EmptyState
        icon="chatbubbles-outline"
        title="No chats yet"
        subtitle="Start a conversation!"
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={chatRooms}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const otherUser = item.users.find((u) => u.id !== user?.id);
          const lastMessage = item.chatMessages[0];

          return (
            <TouchableOpacity
              style={[styles.chatItem, { borderBottomColor: colors.border }]}
              onPress={() =>
                router.push({
                  pathname: `/(tabs)/chat/${item.id}` as any,
                  params: { otherUsername: otherUser?.username || "" },
                })
              }
            >
              <View style={styles.avatarContainer}>
                <Ionicons
                  name="person-circle-outline"
                  size={50}
                  color={colors.textTertiary}
                />
              </View>
              <View style={styles.chatInfo}>
                <View style={styles.chatInfoRow}>
                  <Text style={[styles.username, { color: colors.text }]}>
                    @{otherUser?.username}
                  </Text>
                  {lastMessage && (
                    <Text
                      style={[
                        styles.lastMessageTime,
                        { color: colors.textTertiary },
                      ]}
                    >
                      {formatLastMessageTime(lastMessage.createdAt)}
                    </Text>
                  )}
                </View>
                <View style={styles.chatInfoRow}>
                  {lastMessage ? (
                    <Text
                      style={[
                        styles.lastMessage,
                        { color: colors.textTertiary },
                      ]}
                      numberOfLines={1}
                    >
                      {lastMessage.content}
                    </Text>
                  ) : (
                    <Text
                      style={[styles.noMessage, { color: colors.placeholder }]}
                    >
                      No messages yet
                    </Text>
                  )}
                  {item.hasUnread && (
                    <View
                      style={[
                        styles.unreadDot,
                        { backgroundColor: colors.primary },
                      ]}
                    />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : null
        }
      />
    </View>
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
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  avatarContainer: {
    marginRight: 12,
  },
  chatInfo: {
    flex: 1,
    minWidth: 0,
  },
  chatInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 8,
  },
  username: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
    minWidth: 0,
  },
  lastMessageTime: {
    fontSize: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  lastMessage: {
    fontSize: 14,
  },
  noMessage: {
    fontSize: 14,
    fontStyle: "italic",
  },
  loader: {
    padding: 16,
  },
});
