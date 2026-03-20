import { Emotion } from "@/types/post";

export interface ThemeColors {
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderLight: string;
  primary: string;
  danger: string;
  input: string;
  inputBorder: string;
  placeholder: string;
  shadow: string;
  overlay: string;
}

export const lightTheme: ThemeColors = {
  background: "#fff",
  surface: "#fff",
  card: "#f9f9f9",
  text: "#000",
  textSecondary: "#333",
  textTertiary: "#666",
  border: "#eee",
  borderLight: "#f5f5f5",
  primary: "#ff4757",
  danger: "#ff4757",
  input: "#fff",
  inputBorder: "#ddd",
  placeholder: "#999",
  shadow: "#000",
  overlay: "rgba(0, 0, 0, 0.3)",
};

export const darkTheme: ThemeColors = {
  background: "#000",
  surface: "#1a1a1a",
  card: "#2a2a2a",
  text: "#fff",
  textSecondary: "#e0e0e0",
  textTertiary: "#ccc",
  border: "#333",
  borderLight: "#2a2a2a",
  primary: "#FFD60A",
  danger: "#ff6b7a",
  input: "#2a2a2a",
  inputBorder: "#444",
  placeholder: "#666",
  shadow: "#000",
  overlay: "rgba(0, 0, 0, 0.7)",
};

export const emotionColors: Record<Emotion, string> = {
  ANGER: "#ff4757",
  ANXIETY: "#FE8F0B",
  JOY: "#ffd60a",
  CALM: "#00b894",
  SADNESS: "#0583F2",
  FEAR: "#4b6584",
  LONELINESS: "#9980fa",
  NUMB: "#666",
  EXCITEMENT: "#FC67B4",
};