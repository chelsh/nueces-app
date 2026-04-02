export type Emotion =
  | "ANGER"
  | "ANXIETY"
  | "JOY"
  | "CALM"
  | "SADNESS"
  | "FEAR"
  | "LONELINESS"
  | "NUMB"
  | "EXCITEMENT";

export type EmotionVisibility = "VISIBLE" | "HIDDEN";

export interface Post {
  id: number;
  title: string;
  content: string;
  emotion?: Emotion | null;
  emotionVisibility?: EmotionVisibility;
  user: {
    id?: number;
    username: string;
  };
  _count: {
    likes: number;
    comments: number;
  };
  createdAt: string;
}

export interface Comment {
  id: number;
  content: string;
  deletedAt: string | null;
  user: {
    id: number;
    username: string;
  };
  childrenComments: Comment[];
  _count: {
    commentLikes: number;
  };
  createdAt: string;
}

export interface PostDetail extends Post {
  user: {
    id: number;
    username: string;
  };
  comments: Comment[];
  isLiked: boolean;
}
