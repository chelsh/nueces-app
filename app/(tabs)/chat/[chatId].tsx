import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
} from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { connectChatSocket, getChatSocket } from "@/lib/chatSocket";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { Button } from "@/components/ui/button";
import { chatFormatTime } from "@/lib/formatTime";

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
  isBlockedByOther?: boolean;
  isOtherUserDeleted?: boolean;
}

const fetchChatRoom = async (chatId: string): Promise<ChatRoom> => {
  const { data } = await api.get(`/chats/${chatId}`);
  return data;
};

interface MessagesResponse {
  messages: Message[];
  otherUserLastReadMessageId: number | null;
}

const MESSAGES_PAGE_SIZE = 30;

const fetchMessages = async (
  chatId: string,
  pageParam: number | undefined,
): Promise<MessagesResponse> => {
  const params: { limit: number; lastId?: number } = {
    limit: MESSAGES_PAGE_SIZE,
  };
  if (pageParam != null) params.lastId = pageParam;
  const { data } = await api.get<MessagesResponse>(
    `/chats/${chatId}/messages`,
    {
      params,
    },
  );
  return data;
};



function sameMinute(createdAtA: string, createdAtB: string): boolean {
  const a = new Date(createdAtA);
  const b = new Date(createdAtB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate() &&
    a.getHours() === b.getHours() &&
    a.getMinutes() === b.getMinutes()
  );
}

/** 로컬 날짜(연/월/일) 기준 키 - 날짜 구분선용 */
function getLocalDateKey(createdAt: string): string {
  const d = new Date(createdAt);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** 구분선 표기: month/day/year (로컬) */
function formatDateForSeparator(createdAt: string): string {
  const d = new Date(createdAt);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

type ChatListItem =
  | { type: "message"; message: Message; messageIndex: number }
  | { type: "date"; dateKey: string; dateLabel: string };

const REPORT_REASONS = [
  "Spam",
  "Harassment or Bullying",
  "Inappropriate Content",
  "Violence or Threats",
  "Other",
];

export default function ChatRoomScreen() {
  const { chatId, otherUsername } = useLocalSearchParams<{
    chatId: string;
    otherUsername?: string;
  }>();
  const navigation = useNavigation();
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [message, setMessage] = useState("");
  const flatListRef = useRef<FlatList>(null);
  const queryClient = useQueryClient();

  const blockUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      await api.post(`/users/${userId}/block`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
      queryClient.invalidateQueries({ queryKey: ["blockedUsers"] });
      queryClient.invalidateQueries({ queryKey: ["recentPosts"] });
      Alert.alert("Blocked", "This user has been blocked.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to block user",
      );
    },
  });

  const reportUserMutation = useMutation({
    mutationFn: async (data: { userId: number; reason: string }) => {
      await api.post(`/users/${data.userId}/report`, {
        reason: data.reason,
      });
    },
    onSuccess: () => {
      Alert.alert(
        "Reported",
        "Thank you for your report. We will review this user.",
      );
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to report user",
      );
    },
  });

  const handleHeaderMenu = (otherUserId: number, otherName: string) => {
    Alert.alert(`@${otherName}`, "", [
      {
        text: "Report User",
        onPress: () => {
          Alert.alert("Report", "Why are you reporting this user?", [
            ...REPORT_REASONS.map((reason) => ({
              text: reason,
              onPress: () =>
                reportUserMutation.mutate({ userId: otherUserId, reason }),
            })),
            { text: "Cancel", style: "cancel" as const },
          ]);
        },
      },
      {
        text: "Block User",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            "Block User",
            `Are you sure you want to block @${otherName}? You will no longer see their posts or messages.`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Block",
                style: "destructive",
                onPress: () => blockUserMutation.mutate(otherUserId),
              },
            ],
          );
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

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

  // chatRoom 데이터로부터 상대방 username 업데이트 (fallback) + 헤더 메뉴
  useEffect(() => {
    if (chatRoom && user) {
      const otherUser = chatRoom.users.find((u) => u.id !== user.id);
      if (otherUser) {
        if (!otherUsername) {
          navigation.setOptions({
            title: `@${otherUser.username}`,
          });
        }
        navigation.setOptions({
          headerRight: () => (
            <TouchableOpacity
              onPress={() =>
                handleHeaderMenu(otherUser.id, otherUser.username)
              }
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={22}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
        });
      }
    }
  }, [chatRoom, user, otherUsername, navigation, colors]);

  // 채팅방 입장 시 최신 메시지 로드 + 목록 무효화, 퇴장 시에도 목록 갱신
  useEffect(() => {
    if (!chatId) return;
    queryClient.invalidateQueries({ queryKey: ["messages", chatId] });
    queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
    return () => {
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
    };
  }, [chatId, queryClient]);

  const chatListRefetchedForChatIdRef = useRef<string | null>(null);

  const {
    data: messagesData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["messages", chatId],
    queryFn: async ({ pageParam }) => {
      const result = await fetchMessages(chatId!, pageParam);
      return result;
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.messages.length < MESSAGES_PAGE_SIZE) return undefined;
      return lastPage.messages[0].id;
    },
    initialPageParam: undefined as number | undefined,
    enabled: !!chatId,
  });

  // 메시지 로드 완료 시 채팅 목록을 백그라운드에서 미리 refetch → 목록 복귀 시 unreadDot 즉시 반영
  useEffect(() => {
    if (
      !chatId ||
      !messagesData?.pages?.length ||
      chatListRefetchedForChatIdRef.current === chatId
    )
      return;
    chatListRefetchedForChatIdRef.current = chatId;
    queryClient.refetchQueries({ queryKey: ["chatRooms"] });
  }, [chatId, messagesData?.pages?.length, queryClient]);

  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);

  const messages = (messagesData?.pages ?? [])
    .slice()
    .reverse()
    .flatMap((p) => p.messages);
  const otherUserLastReadMessageId =
    messagesData?.pages[0]?.otherUserLastReadMessageId ?? null;

  const allMessages = useMemo(
    () => [...messages, ...optimisticMessages],
    [messages, optimisticMessages],
  );

  const listItems = useMemo((): ChatListItem[] => {
    const items: ChatListItem[] = [];
    for (let i = 0; i < allMessages.length; i++) {
      const msg = allMessages[i];
      const prev = allMessages[i - 1];
      if (
        !prev ||
        getLocalDateKey(msg.createdAt) !== getLocalDateKey(prev.createdAt)
      ) {
        items.push({
          type: "date",
          dateKey: getLocalDateKey(msg.createdAt),
          dateLabel: formatDateForSeparator(msg.createdAt),
        });
      }
      items.push({ type: "message", message: msg, messageIndex: i });
    }
    return items;
  }, [allMessages]);

  // 내 메시지 중 "Read"는 상대가 읽은 가장 마지막 것에만, "Unread"는 읽지 않은 가장 마지막 것에만 표시
  const { lastReadMessageIdAmongMine, lastUnreadMessageIdAmongMine } =
    useMemo(() => {
      const myIds = allMessages
        .filter((m) => m.user.id === user?.id && m.id > 0)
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

  const [sendPending, setSendPending] = useState(false);
  const setSendPendingRef = useRef(setSendPending);
  const sendFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  setSendPendingRef.current = setSendPending;

  // 소켓 연결 및 방 입장 / 이벤트 구독
  useEffect(() => {
    if (!chatId || !user) return;
    let cleanup: (() => void) | null = null;
    connectChatSocket()
      .then((sock) => {
        sock.emit("join_chat_room", { chatId });
        const onNewMessage = (payload: {
          message: Message;
          otherUserLastReadMessageId: number | null;
        }) => {
          queryClient.setQueryData<InfiniteData<MessagesResponse>>(
            ["messages", chatId],
            (old) => {
              if (!old?.pages?.length) return old;
              const pages = [...old.pages];
              pages[0] = {
                ...pages[0],
                messages: [...pages[0].messages, payload.message],
                otherUserLastReadMessageId:
                  payload.otherUserLastReadMessageId ??
                  pages[0].otherUserLastReadMessageId,
              };
              return { ...old, pages };
            },
          );
          if (payload.message.user.id === user.id) {
            if (sendFallbackTimerRef.current) {
              clearTimeout(sendFallbackTimerRef.current);
              sendFallbackTimerRef.current = null;
            }
            setSendPendingRef.current(false);
            setOptimisticMessages((prev) => prev.slice(1));
          }
        };
        const onReadCursorUpdated = (payload: {
          userId: number;
          lastReadMessageId: number;
        }) => {
          if (payload.userId === user?.id) return;
          queryClient.setQueryData<InfiniteData<MessagesResponse>>(
            ["messages", chatId],
            (old) => {
              if (!old?.pages?.length) return old;
              const pages = [...old.pages];
              pages[0] = {
                ...pages[0],
                otherUserLastReadMessageId: payload.lastReadMessageId,
              };
              return { ...old, pages };
            },
          );
        };
        sock.on("new_message", onNewMessage);
        sock.on("read_cursor_updated", onReadCursorUpdated);
        cleanup = () => {
          sock.off("new_message", onNewMessage);
          sock.off("read_cursor_updated", onReadCursorUpdated);
          sock.emit("leave_chat_room", { chatId });
        };
      })
      .catch((err) => console.warn("Chat socket connect failed:", err));
    return () => {
      cleanup?.();
    };
  }, [chatId, user, queryClient]);

  const handleSend = () => {
    const content = message.trim();
    if (!content || !chatId || !user) return;
    const sock = getChatSocket();
    if (!sock?.connected) {
      console.warn("Socket not connected");
      return;
    }
    const tempMessage: Message = {
      id: -Date.now(),
      content,
      user: { id: user.id, username: user.username ?? "" },
      createdAt: new Date().toISOString(),
    };
    setOptimisticMessages((prev) => [...prev, tempMessage]);
    setSendPending(true);
    setMessage("");
    sendFallbackTimerRef.current = setTimeout(
      () => setSendPending(false),
      5000,
    );
    sock.once("send_message_error", () => {
      if (sendFallbackTimerRef.current) {
        clearTimeout(sendFallbackTimerRef.current);
        sendFallbackTimerRef.current = null;
      }
      setSendPending(false);
      setMessage(content);
      setOptimisticMessages((prev) => prev.slice(0, -1));
    });
    sock.emit("send_message", { chatId, content });
  };

  const prevNewestCountRef = useRef(0);
  useEffect(() => {
    const newestCount = messagesData?.pages[0]?.messages.length ?? 0;
    if (
      prevNewestCountRef.current > 0 &&
      newestCount > prevNewestCountRef.current
    ) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
    prevNewestCountRef.current = newestCount;
  }, [messagesData?.pages]);

  // 입장 시 맨 아래로 스크롤해 최신 메시지가 보이게
  const pages = useMemo(
    () => messagesData?.pages ?? [],
    [messagesData?.pages],
  );
  const pagesLength = pages.length;
  const firstPageMessagesLength = pages[0]?.messages?.length ?? 0;
  useEffect(() => {
    if (
      pagesLength === 1 &&
      firstPageMessagesLength > 0 &&
      !isFetchingNextPage
    ) {
      const t = setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 250);
      return () => clearTimeout(t);
    }
  }, [pages, pagesLength, firstPageMessagesLength, isFetchingNextPage]);

  // 키보드가 올라오면 맨 아래로 스크롤해 최신 메시지가 키보드 위에 보이게
  useEffect(() => {
    const eventName =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const sub = Keyboard.addListener(eventName, () => {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 30);
    });
    return () => sub.remove();
  }, []);

  if (isLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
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
      {chatRoom?.isOtherUserDeleted && (
        <View
          style={[styles.blockedBanner, { backgroundColor: colors.card }]}
        >
          <Ionicons name="person-remove-outline" size={16} color={colors.textTertiary} />
          <Text style={[styles.blockedBannerText, { color: colors.textTertiary }]}>
            This user has deleted their account. You can no longer send messages.
          </Text>
        </View>
      )}
      {chatRoom?.isBlockedByOther && !chatRoom?.isOtherUserDeleted && (
        <View
          style={[styles.blockedBanner, { backgroundColor: colors.card }]}
        >
          <Ionicons name="ban-outline" size={16} color={colors.textTertiary} />
          <Text style={[styles.blockedBannerText, { color: colors.textTertiary }]}>
            This user has blocked you. You can no longer send messages.
          </Text>
        </View>
      )}
      <FlatList
        ref={flatListRef}
        data={listItems}
        keyExtractor={(item) =>
          item.type === "message"
            ? item.message.id.toString()
            : `date-${item.dateKey}`
        }
        contentContainerStyle={styles.messagesList}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y < 120 && hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        scrollEventThrottle={200}
        ListHeaderComponent={
          isFetchingNextPage ? (
            <View style={styles.loadMoreLoader}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          if (item.type === "date") {
            return (
              <View style={styles.dateSeparatorWrapper}>
                <View
                  style={[
                    styles.dateSeparatorLine,
                    { backgroundColor: colors.border },
                  ]}
                />
                <Text
                  style={[
                    styles.dateSeparatorText,
                    { color: colors.textTertiary },
                  ]}
                >
                  {item.dateLabel}
                </Text>
                <View
                  style={[
                    styles.dateSeparatorLine,
                    { backgroundColor: colors.border },
                  ]}
                />
              </View>
            );
          }
          const { message: itemMsg, messageIndex } = item;
          const isMyMessage = itemMsg.user.id === user?.id;
          const isFirstInStreak =
            messageIndex === 0 ||
            allMessages[messageIndex - 1].user.id !== itemMsg.user.id;
          const showUsername = !isMyMessage && isFirstInStreak;
          const next = allMessages[messageIndex + 1];
          const showTime =
            !next ||
            next.user.id !== itemMsg.user.id ||
            !sameMinute(itemMsg.createdAt, next.createdAt);
          const isOptimistic = itemMsg.id < 0;
          return (
            <View
              style={[
                styles.messageWrapper,
                isMyMessage
                  ? styles.myMessageWrapper
                  : styles.otherMessageWrapper,
                isOptimistic && { opacity: 0.5 },
              ]}
            >
              {showUsername && (
                <Text
                  style={[
                    styles.messageUsername,
                    { color: colors.textTertiary },
                  ]}
                >
                  @{itemMsg.user.username}
                </Text>
              )}
              <View style={styles.messageContainer}>
                {isMyMessage && showTime && (
                  <Text
                    style={[styles.messageTime, { color: colors.textTertiary }]}
                  >
                    {chatFormatTime(itemMsg.createdAt)}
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
                    {itemMsg.content}
                  </Text>
                </View>
                {!isMyMessage && showTime && (
                  <Text
                    style={[styles.messageTime, { color: colors.textTertiary }]}
                  >
                    {chatFormatTime(itemMsg.createdAt)}
                  </Text>
                )}
              </View>
              {isMyMessage &&
                (itemMsg.id === lastReadMessageIdAmongMine ||
                  itemMsg.id === lastUnreadMessageIdAmongMine) && (
                  <Text
                    style={[styles.readStatus, { color: colors.textTertiary }]}
                  >
                    {itemMsg.id === lastReadMessageIdAmongMine
                      ? "Read"
                      : "Unread"}
                  </Text>
                )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="chatbubbles-outline"
              size={48}
              color={colors.border}
            />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No messages yet
            </Text>
            <Text
              style={[styles.emptySubtext, { color: colors.textSecondary }]}
            >
              Start chatting with @{otherUser?.username}
            </Text>
          </View>
        }
      />

      {chatRoom?.isOtherUserDeleted || chatRoom?.isBlockedByOther ? (
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.blockedInputText, { color: colors.placeholder }]}>
            You cannot reply to this conversation.
          </Text>
        </View>
      ) : (
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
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
          loading={sendPending}
          disabled={!message.trim()}
          size="small"
        />
      </View>
      )}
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
  loadMoreLoader: {
    paddingVertical: 12,
    alignItems: "center",
  },
  dateSeparatorWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
    gap: 8,
  },
  dateSeparatorLine: {
    flex: 1,
    height: 1,
  },
  dateSeparatorText: {
    fontSize: 12,
  },
  messageWrapper: {
    marginBottom: 4,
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
  blockedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  blockedBannerText: {
    fontSize: 13,
    flex: 1,
  },
  blockedInputText: {
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 4,
  },
});
