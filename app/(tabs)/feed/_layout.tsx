import { Stack } from "expo-router";

export default function FeedLayout() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: "",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Jellies",
        }}
      />
    </Stack>
  );
}
