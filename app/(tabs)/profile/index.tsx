import React, { useState, useLayoutEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import JellyIcon from "@/assets/icons/jellyIcon";

export default function ProfileScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { user, isLoading: authLoading } = useAuth();
  const { colors } = useTheme();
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

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile/setting")}
        >
          <Ionicons
            name="settings-outline"
            size={24}
            color={colors.primary}
            style={{ marginRight: 4 }}
          />
        </TouchableOpacity>
      ),
    });
  }, [navigation, router, colors]);

  if (authLoading) {
    return (
      <View
        style={[styles.centerContainer, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.userSection, { borderBottomColor: colors.border }]}>
        <View style={styles.avatarContainer}>
          <Image
            source={require("@/assets/images/profile.png")}
            style={styles.avatarImage}
          />
        </View>
        <View style={styles.usernameContainer}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Username
          </Text>
          {isEditing ? (
            <View>
              <TextInput
                style={[
                  styles.usernameInput,
                  {
                    borderColor: colors.inputBorder,
                    backgroundColor: colors.input,
                    color: colors.text,
                  },
                ]}
                value={username}
                onChangeText={setUsername}
                autoFocus
                placeholderTextColor={colors.placeholder}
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
              <View
                style={[
                  styles.usernameDisplay,
                  { borderColor: colors.inputBorder },
                ]}
              >
                <Text style={[styles.usernameText, { color: colors.text }]}>
                  {user?.username}
                </Text>
                <Ionicons name="pencil" size={20} color={colors.primary} />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.menuSection}>
        <TouchableOpacity
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
          onPress={() => router.push("/(tabs)/profile/myPosts")}
        >
          <JellyIcon color={colors.text} size={24} />
          <Text style={[styles.menuText, { color: colors.text }]}>
            My Jellies
          </Text>
          <Ionicons name="chevron-forward" size={24} color={colors.border} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
          onPress={() => router.push("/(tabs)/profile/likedPosts")}
        >
          <Ionicons name="heart-outline" size={24} color={colors.text} />
          <Text style={[styles.menuText, { color: colors.text }]}>
            Liked Jellies
          </Text>
          <Ionicons name="chevron-forward" size={24} color={colors.border} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { borderBottomColor: colors.border }]}
          onPress={() => router.push("/(tabs)/profile/commentedPosts")}
        >
          <Ionicons name="chatbox-outline" size={24} color={colors.text} />
          <Text style={[styles.menuText, { color: colors.text }]}>
            Commented Jellies
          </Text>
          <Ionicons name="chevron-forward" size={24} color={colors.border} />
        </TouchableOpacity>
      </View>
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
  userSection: {
    padding: 24,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  avatarContainer: {
    marginBottom: 8,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  usernameContainer: {
    width: "100%",
  },
  label: {
    fontSize: 14,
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
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
});
