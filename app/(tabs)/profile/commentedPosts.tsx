import React from "react";
import { View, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PostCard } from "@/components/post-card";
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
  const router = useRouter();
  const { colors } = useTheme();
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
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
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
            onPress={() => router.push(`/(tabs)/profile/${item.id}` as any)}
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
});
