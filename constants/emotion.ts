import type { Emotion } from "@/types/post";

export const EMOTION_LABELS: Record<Emotion, { label: string }> = {
  ANGER: { label: "Anger" },
  ANXIETY: { label: "Anxiety" },
  JOY: { label: "Joy" },
  CALM: { label: "Calm" },
  SADNESS: { label: "Sadness" },
  FEAR: { label: "Fear" },
  LONELINESS: { label: "Loneliness" },
  NUMB: { label: "Numb" },
  EXCITEMENT: { label: "Excitement" },
};
