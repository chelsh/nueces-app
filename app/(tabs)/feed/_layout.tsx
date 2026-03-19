import { useTheme } from "@/contexts/theme-context";
import { Stack } from "expo-router";

export default function FeedLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "",
        contentStyle: { backgroundColor: colors.background },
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
