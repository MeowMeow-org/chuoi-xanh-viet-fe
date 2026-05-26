import { axiosInstance } from "@/lib/axios";

import type { AgriTrendResponse } from "./index";

export const agriTrendService = {
  getAgriTrend: async (refresh?: boolean): Promise<AgriTrendResponse> => {
    return axiosInstance.get<AgriTrendResponse, AgriTrendResponse>("/agri-trend", {
      params: refresh ? { refresh: true } : undefined,
      timeout: 30000,
      // Lần tải đầu: trang đã có khung lỗi riêng, không bật thêm toast.
      // Bấm "Làm mới": giữ toast vì trang không có chỗ báo lỗi khác.
      skipErrorToast: !refresh,
    });
  },
};
