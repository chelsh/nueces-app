import { io, Socket } from "socket.io-client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "./api";

let socket: Socket | null = null;

export function getChatSocket(): Socket | null {
  return socket;
}

export async function connectChatSocket(): Promise<Socket> {
  if (socket?.connected) return socket;
  const token = await AsyncStorage.getItem("accessToken");
  if (!token) throw new Error("No access token");
  socket = io(API_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
  });
  return socket;
}

export function disconnectChatSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
