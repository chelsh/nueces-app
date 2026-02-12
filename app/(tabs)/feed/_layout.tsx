import { Stack, useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function FeedLayout() {
  const router = useRouter();

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Feed',
          headerRight: () => (
            <TouchableOpacity onPress={() => router.push('/createPost')}>
              <Ionicons name="add-circle-outline" size={28} color="#007AFF" />
            </TouchableOpacity>
          ),
        }}
      />
      <Stack.Screen name="[postId]" options={{ title: 'Post Details' }} />
    </Stack>
  );
}
