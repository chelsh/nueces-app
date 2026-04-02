import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
// export const API_URL = "http://localhost:3000";
if (!API_URL) {
  throw new Error("EXPO_PUBLIC_API_URL is not set");
}

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(
        `→ ${config.method?.toUpperCase()} ${config.url} [with token]`,
      );
    } else {
      console.log(`→ ${config.method?.toUpperCase()} ${config.url} [no token]`);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem("refreshToken");
        if (refreshToken) {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });

          await AsyncStorage.setItem("accessToken", data.accessToken);
          await AsyncStorage.setItem("refreshToken", data.refreshToken);

          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError: any) {
        // 401일 때만 토큰 삭제 (DB 오류/네트워크 에러 등 500/network error는 토큰 유지)
        if (refreshError.response?.status === 401) {
          await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
