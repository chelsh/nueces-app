import React from "react";
import { useLocalSearchParams } from "expo-router";
import { PostDetailContent } from "@/components/post-detail-content";

export default function PostDetailScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();

  return <PostDetailContent postId={postId!} />;
}
