import { useAuthStore } from "@/store/useAuthStore";
import axios from "axios";
import { loginUrlForCurrentPage } from "@/lib/authRedirect";
import { toast } from "@/components/ui/toast";
import { clearAuthCookies, saveAuthCookies } from "@/services/auth/storage";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Trang tự hiển thị lỗi tại chỗ → không bật toast toàn cục (tránh báo lỗi 2 lần). */
    skipErrorToast?: boolean;
  }
}

/** Thông báo thân thiện khi server không trả message (không lộ "Request failed with status code …"). */
export function friendlyErrorMessage(status?: number): string {
  if (!status) return "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.";
  if (status === 404) return "Không tìm thấy dữ liệu bạn yêu cầu.";
  if (status === 429) return "Bạn thao tác quá nhanh, vui lòng thử lại sau giây lát.";
  if (status >= 500) return "Máy chủ đang gặp sự cố, vui lòng thử lại sau.";
  return "Đã có lỗi xảy ra, vui lòng thử lại.";
}

/** BE trả 422 dạng { message: "Validation Error", data: { field: "lý do" } } → lấy lý do cụ thể để hiển thị. */
function validationErrorMessage(data: unknown): string {
  const reasons =
    data && typeof data === "object" ? Object.values(data) : [];
  const reason = reasons.find(
    (r): r is string =>
      typeof r === "string" && r.trim() !== "" && r !== "Invalid value",
  );
  return reason ?? "Thông tin chưa hợp lệ, vui lòng kiểm tra lại.";
}

export const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((p) => {
    if (token) p.resolve(token);
    else p.reject(error);
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => {
    return response.data?.data !== undefined
      ? response.data.data
      : response.data;
  },
  async (error) => {
    const originalRequest = error.config;

    // Request gửi lúc còn đăng nhập nhưng trả lỗi sau khi đã đăng xuất → bỏ qua, không toast / refresh token.
    if (
      originalRequest?.headers?.Authorization &&
      !useAuthStore.getState().accessToken
    ) {
      return Promise.reject(error);
    }

    const notAuthReqs = !originalRequest.url?.includes("/auth/");
    const is401 = error.response?.status === 401;
    const notRetriedYet = !originalRequest._retry;

    if (is401 && notAuthReqs && notRetriedYet) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh-token`,
          { refreshToken: useAuthStore.getState().refreshToken },
          { withCredentials: true },
        );

        const newAccessToken: string =
          res.data?.data?.accessToken ?? res.data?.accessToken;
        const newRefreshToken: string =
          res.data?.data?.refreshToken ?? res.data?.refreshToken;

        useAuthStore.getState().setAuth({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          user: useAuthStore.getState().user,
        });
        saveAuthCookies({
          accessToken: newAccessToken,
          role: useAuthStore.getState().user?.role,
        });

        processQueue(null, newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        useAuthStore.getState().clearAuth();
        clearAuthCookies();
        toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        window.location.href = loginUrlForCurrentPage();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    const status = error.response?.status;
    const rawMessage = error.response?.data?.message;
    const message =
      rawMessage === "Validation Error"
        ? validationErrorMessage(error.response?.data?.data)
        : (rawMessage ?? friendlyErrorMessage(status));
    if (
      status === 403 &&
      typeof message === "string" &&
      message.startsWith("Tài khoản đã bị khóa")
    ) {
      useAuthStore.getState().clearAuth();
      clearAuthCookies();
      if (typeof window !== "undefined") {
        window.location.href = loginUrlForCurrentPage();
      }
      return Promise.reject(error);
    }

    const isLogoutEndpoint = originalRequest.url?.includes("/auth/logout");

    if (!isLogoutEndpoint && !originalRequest?.skipErrorToast) {
      toast.error(message);
    }

    return Promise.reject(error);
  },
);

