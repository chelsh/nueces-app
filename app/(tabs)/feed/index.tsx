import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  RefreshControl,
  Image,
  Animated,
} from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/contexts/theme-context";
import { Ionicons } from "@expo/vector-icons";
import Carousel from "react-native-reanimated-carousel";
import { PostDetailContent } from "@/components/post-detail-content";
import CreatePostIcon from "@/assets/icons/createPostIcon";
import { router } from "expo-router";
import { postFormatTime } from "@/lib/formatTime";
import { EMOTION_LABELS } from "@/constants/emotion";
import { emotionColors } from "@/constants/colors";
import JellyIcon from "@/assets/icons/jellyIcon";
import type { Post } from "@/types/post";

type CarouselItem = Post | { id: -1; _isLoader: true };

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH * 0.85;
const CARD_HEIGHT = SCREEN_HEIGHT * 0.65;

export default function FeedScreen() {
  const { colors } = useTheme();
  const [showCarousel, setShowCarousel] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [lastCarouselIndex, setLastCarouselIndex] = useState(0);
  const bounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!showCarousel) {
      // Bounce animation loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: -10,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [showCarousel, bounceAnim]);

  const {
    data,
    isLoading,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["recentPosts"],
    queryFn: async ({ pageParam }) => {
      const { data: res } = await api.get<Post[]>("/posts", {
        params: { limit: 10, ...(pageParam != null && { lastId: pageParam }) },
      });
      return res;
    },
    getNextPageParam: (lastPage) =>
      lastPage.length === 0 ? undefined : lastPage[lastPage.length - 1].id,
    initialPageParam: undefined as number | undefined,
    enabled: showCarousel,
  });

  const posts = data?.pages.flat() ?? [];
  const carouselData: CarouselItem[] = isFetchingNextPage
    ? [...posts, { id: -1, _isLoader: true }]
    : posts;

  const handleLoadJellies = () => {
    setShowCarousel(true);
  };

  const handleClose = () => {
    setShowCarousel(false);
  };

  const handleCardPress = (postId: number) => {
    setSelectedPostId(postId);
  };

  if (!showCarousel) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <Animated.View
          style={[
            styles.speechBubbleContainer,
            { transform: [{ translateY: bounceAnim }] },
          ]}
        >
          <View style={[styles.bubble, { backgroundColor: colors.card }]}>
            <Text style={[styles.bubbleText, { color: colors.text }]}>
              Click to load jellies
            </Text>
          </View>
          <View style={styles.tailContainer}>
            <View
              style={[styles.bubbleTail, { backgroundColor: colors.card }]}
            />
          </View>
        </Animated.View>
        <Pressable onPress={handleLoadJellies}>
          <Image
            source={require("@/assets/images/jellies.png")}
            style={styles.jelliesImage}
          />
        </Pressable>
        <View style={styles.createPostButtonContainer}>
          <TouchableOpacity onPress={() => router.push("/createPost")}>
            <CreatePostIcon color={colors.primary} size={40} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Modal
      visible={showCarousel}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View
        style={[styles.modalContainer, { backgroundColor: colors.background }]}
      >
        {/* Close Button */}
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <Ionicons name="close" size={32} color={colors.text} />
        </TouchableOpacity>

        {/* Post detail overlay on top of carousel (carousel stays mounted) */}
        {selectedPostId != null && (
          <PostDetailContent
            postId={String(selectedPostId)}
            onBack={() => setSelectedPostId(null)}
            onDismissAll={() => {
              setSelectedPostId(null);
              setShowCarousel(false);
            }}
          />
        )}

        {isLoading || isRefetching ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : posts && posts.length > 0 ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => refetch()}
                tintColor={colors.primary}
              />
            }
          >
            <Carousel
              width={SCREEN_WIDTH}
              height={CARD_HEIGHT}
              data={carouselData}
              defaultIndex={
                posts.length > 0
                  ? Math.min(lastCarouselIndex, posts.length - 1)
                  : 0
              }
              onSnapToItem={(index) => {
                setLastCarouselIndex(index);
                if (
                  hasNextPage &&
                  !isFetchingNextPage &&
                  index >= Math.max(0, posts.length - 2)
                ) {
                  fetchNextPage();
                }
              }}
              renderItem={({ item }: { item: CarouselItem }) =>
                "_isLoader" in item && item._isLoader ? (
                  <View
                    style={[
                      styles.card,
                      styles.loaderCard,
                      { backgroundColor: colors.card },
                    ]}
                  >
                    <ActivityIndicator size="small" color={colors.primary} />
                  </View>
                ) : (
                  <Pressable
                    style={[styles.card, { backgroundColor: colors.card }]}
                    onPress={() => handleCardPress((item as Post).id)}
                  >
                    <View style={styles.cardContent}>
                      {(item as Post).emotion && (
                        <View
                          style={[
                            styles.emotionBadge,
                            { backgroundColor: colors.background },
                          ]}
                        >
                          <JellyIcon
                            color={emotionColors[(item as Post).emotion!]}
                            size={18}
                            fill={emotionColors[(item as Post).emotion!]}
                          />
                          <Text
                            style={[
                              styles.emotionText,
                              { color: emotionColors[(item as Post).emotion!] },
                            ]}
                          >
                            {EMOTION_LABELS[(item as Post).emotion!].label}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[styles.cardTitle, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        {(item as Post).title}
                      </Text>
                      <Text
                        style={[
                          styles.cardBody,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={10}
                      >
                        {(item as Post).content}
                      </Text>
                      <View style={styles.cardFooter}>
                        <Text
                          style={[
                            styles.cardMeta,
                            { color: colors.textTertiary },
                          ]}
                        >
                          by {(item as Post).user.username}
                        </Text>
                        <View style={styles.cardStatsContainer}>
                          <View style={styles.cardStats}>
                            <View style={styles.statItem}>
                              <Ionicons
                                name="heart-outline"
                                size={16}
                                color={colors.textTertiary}
                              />
                              <Text
                                style={[
                                  styles.statText,
                                  { color: colors.textTertiary },
                                ]}
                              >
                                {(item as Post)._count.likes}
                              </Text>
                            </View>
                            <View style={styles.statItem}>
                              <Ionicons
                                name="chatbubble-outline"
                                size={16}
                                color={colors.textTertiary}
                              />
                              <Text
                                style={[
                                  styles.statText,
                                  { color: colors.textTertiary },
                                ]}
                              >
                                {(item as Post)._count.comments}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.statItem}>
                            <Text
                              style={[
                                styles.statText,
                                { color: colors.textTertiary },
                              ]}
                            >
                              {postFormatTime((item as Post).createdAt)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                )
              }
              loop={false}
              mode="parallax"
              modeConfig={{
                parallaxScrollingScale: 0.9,
                parallaxScrollingOffset: 50,
              }}
            />
          </ScrollView>
        ) : (
          <View style={styles.centerContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No Jelly yet!
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    flex: 1,
    paddingTop: 60,
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 8,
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
    padding: 8,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loaderCard: {
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    marginHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  emotionBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  emotionText: {
    fontSize: 12,
    fontWeight: "500",
  },
  cardTitle: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 16,
  },
  cardBody: {
    fontSize: 16,
    lineHeight: 24,
    flex: 1,
  },
  cardFooter: {
    marginTop: 16,
  },
  cardMeta: {
    fontSize: 14,
    marginBottom: 8,
  },
  cardStatsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardStats: {
    flexDirection: "row",
    gap: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 14,
  },
  emptyText: {
    fontSize: 18,
  },
  speechBubbleContainer: {
    alignItems: "center",
  },
  bubble: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  bubbleText: {
    fontSize: 16,
    fontWeight: "600",
  },
  tailContainer: {
    width: 30,
    height: 20,
    overflow: "hidden",
    alignItems: "center",
  },
  bubbleTail: {
    width: 14,
    height: 14,
    transform: [{ rotate: "45deg" }],
    marginTop: -7,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  jelliesImage: {
    width: 200,
    height: 200,
    resizeMode: "contain",
  },
  createPostButtonContainer: {
    position: "absolute",
    bottom: 20,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
});
