import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState("");
  const queryClient = useQueryClient();

  const updateUsernameMutation = useMutation({
    mutationFn: async (newUsername: string) => {
      const { data } = await api.patch("/auth/me", { username: newUsername });
      return data;
    },
    onSuccess: () => {
      setIsEditing(false);
      Alert.alert("Success", "Username updated successfully");
      // 사용자 정보 다시 가져오기
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (error: any) => {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to update username",
      );
    },
  });

  const handleEditUsername = () => {
    setUsername(user?.username || "");
    setIsEditing(true);
  };

  const handleSaveUsername = () => {
    if (username.trim().length < 3) {
      Alert.alert("Error", "Username must be at least 3 characters");
      return;
    }
    updateUsernameMutation.mutate(username.trim());
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setUsername("");
  };

  if (authLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.userSection}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person-circle-outline" size={80} color="#666" />
        </View>
        <View style={styles.usernameContainer}>
          <Text style={styles.label}>Username</Text>
          {isEditing ? (
            <View>
              <TextInput
                style={styles.usernameInput}
                value={username}
                onChangeText={setUsername}
                autoFocus
              />
              <View style={styles.editButtons}>
                <Button
                  title="Cancel"
                  onPress={handleCancelEdit}
                  variant="outline"
                  size="small"
                  style={{ flex: 1 }}
                />
                <Button
                  title="Save"
                  onPress={handleSaveUsername}
                  size="small"
                  loading={updateUsernameMutation.isPending}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : (
            <TouchableOpacity onPress={handleEditUsername}>
              <View style={styles.usernameDisplay}>
                <Text style={styles.usernameText}>{user?.username}</Text>
                <Ionicons name="pencil" size={20} color="#007AFF" />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.menuSection}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push("/(tabs)/profile/myPosts")}
        >
          <Ionicons name="document-text-outline" size={24} color="#333" />
          <Text style={styles.menuText}>My Posts</Text>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push("/(tabs)/profile/likedPosts")}
        >
          <Ionicons name="heart-outline" size={24} color="#333" />
          <Text style={styles.menuText}>Liked Posts</Text>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push("/(tabs)/profile/commentedPosts")}
        >
          <Ionicons name="chatbox-outline" size={24} color="#333" />
          <Text style={styles.menuText}>Commented Posts</Text>
          <Ionicons name="chevron-forward" size={24} color="#ccc" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  userSection: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    alignItems: "center",
  },
  avatarContainer: {
    marginBottom: 16,
  },
  usernameContainer: {
    width: "100%",
  },
  label: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    textAlign: "center",
  },
  usernameDisplay: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
  },
  usernameText: {
    fontSize: 18,
    fontWeight: "bold",
  },
  usernameInput: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 12,
  },
  editButtons: {
    flexDirection: "row",
    gap: 8,
  },
  menuSection: {
    marginTop: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
});
