import React from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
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

const fetchPosts = async ({ pageParam }: { pageParam?: number }) => {
  const { data } = await api.get<Post[]>("/posts", {
    params: { lastId: pageParam },
  });
  return data;
};

export default function FeedScreen() {
  const { colors } = useTheme();
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ["posts"],
    queryFn: fetchPosts,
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
        icon="newspaper-outline"
        title="No posts yet"
        subtitle="Be the first to create a post!"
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
          />
        )}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor={colors.primary}
          />
        }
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
