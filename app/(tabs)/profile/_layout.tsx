import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Profile' }} />
      <Stack.Screen name="myPosts" options={{ title: 'My Posts' }} />
      <Stack.Screen name="likedPosts" options={{ title: 'Liked Posts' }} />
      <Stack.Screen name="commentedPosts" options={{ title: 'Commented Posts' }} />
      <Stack.Screen name="posts/[postId]" options={{ title: 'Post Details' }} />
    </Stack>
  );
}
