import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "@/store/useAuthStore";

let socketSingleton: Socket | null = null;

function resolveSocketBaseUrl() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
  const base = apiUrl.replace(/\/v1\/api\/?$/, "");
  // API cùng domain (NEXT_PUBLIC_API_URL=/v1/api) → io("") không hợp lệ, dùng origin hiện tại.
  if (!base && typeof window !== "undefined") return window.location.origin;
  return base;
}

export function getChatSocket() {
  if (socketSingleton) return socketSingleton;

  socketSingleton = io(resolveSocketBaseUrl(), {
    path: "/socket.io",
    transports: ["websocket", "polling"],
    autoConnect: false,
    withCredentials: true,
  });

  return socketSingleton;
}

export function connectChatSocketWithToken() {
  const socket = getChatSocket();
  const token = useAuthStore.getState().accessToken;

  if (!token) return socket;

  // Keep auth token updated before connect/reconnect.
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}
