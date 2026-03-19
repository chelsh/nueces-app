import React, { useState } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
} from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { PostCard } from "@/components/post-card";
import { PostDetailContent } from "@/components/post-detail-content";
import { EmptyState } from "@/components/empty-state";
import { useTheme } from "@/contexts/theme-context";

interface Post {
  id: number;
  title: string;
  content: string;
  user: {
    username: string;
  };
  _count: {
    likes: number;
    comments: number;
  };
  createdAt: string;
}

const fetchCommentedPosts = async ({ pageParam }: { pageParam?: number }) => {
  const { data } = await api.get<Post[]>("/posts/my/commented", {
    params: { lastId: pageParam },
  });
  return data;
};

export default function CommentedPostsScreen() {
  const { colors } = useTheme();
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ["commentedPosts"],
      queryFn: fetchCommentedPosts,
      getNextPageParam: (lastPage) => {
        if (lastPage.length === 0) return undefined;
        return lastPage[lastPage.length - 1]?.id;
      },
      initialPageParam: undefined,
    });

  const posts = data?.pages.flat() ?? [];

  if (isLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        icon="chatbox-outline"
        title="No commented posts yet"
        subtitle="Comment on posts to see them here!"
      />
    );
  }

  if (selectedPostId != null) {
    return (
      <PostDetailContent
        postId={String(selectedPostId)}
        onBack={() => setSelectedPostId(null)}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <PostCard
            id={item.id}
            title={item.title}
            content={item.content}
            username={item.user.username}
            likesCount={item._count.likes}
            commentsCount={item._count.comments}
            createdAt={item.createdAt}
            onPress={() => setSelectedPostId(item.id)}
          />
        )}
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
  loader: {
    padding: 16,
  },
  detailOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
  },
  detailBackButton: {
    position: "absolute",
    top: 50,
    left: 8,
    zIndex: 21,
    paddingHorizontal: 8,
    paddingVertical: 6.5,
  },
  detailContent: {
    flex: 1,
    paddingTop: 90,
    minHeight: 0,
  },
});
