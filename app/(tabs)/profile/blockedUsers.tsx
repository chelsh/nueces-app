import React from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Image,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmptyState } from "@/components/empty-state";
import { useTheme } from "@/contexts/theme-context";

interface BlockedUser {
  id: number;
  username: string;
}

export default function BlockedUsersScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const { data: blockedUsers, isLoading } = useQuery({
    queryKey: ["blockedUsers"],
    queryFn: async () => {
      const { data } = await api.get<BlockedUser[]>("/users/blocked");
      return data;
    },
  });

  const unblockMutation = useMutation({
    mutationFn: async (userId: number) => {
      await api.delete(`/users/${userId}/block`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blockedUsers"] });
      queryClient.invalidateQueries({ queryKey: ["recentPosts"] });
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to unblock user",
      );
    },
  });

  const handleUnblock = (userId: number, username: string) => {
    Alert.alert(
      "Unblock User",
      `Are you sure you want to unblock @${username}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unblock",
          onPress: () => unblockMutation.mutate(userId),
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!blockedUsers || blockedUsers.length === 0) {
    return (
      <EmptyState
        icon="checkmark-circle-outline"
        title="No blocked users"
        subtitle="You haven't blocked anyone yet"
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={blockedUsers}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View
            style={[styles.userItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.userInfo}>
              <Image
                source={require("@/assets/images/profile.png")}
                style={styles.avatar}
              />
              <Text style={[styles.username, { color: colors.text }]}>
                @{item.username}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.unblockButton, { borderColor: colors.primary }]}
              onPress={() => handleUnblock(item.id, item.username)}
              disabled={unblockMutation.isPending}
            >
              <Text style={[styles.unblockText, { color: colors.primary }]}>
                Unblock
              </Text>
            </TouchableOpacity>
          </View>
        )}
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
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  username: {
    fontSize: 16,
    fontWeight: "600",
  },
  unblockButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  unblockText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
