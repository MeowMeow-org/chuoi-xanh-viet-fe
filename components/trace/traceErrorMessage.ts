import { isAxiosError } from "axios";

import { friendlyErrorMessage } from "@/lib/axios";

/** Lỗi tra cứu mã truy xuất → câu thông báo cho người dùng (không lộ lỗi kỹ thuật). */
export function traceErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 404 || status === 400) {
      return "Mã không tồn tại hoặc lô bán đã bị vô hiệu hoá. Kiểm tra lại mã in trên bao bì.";
    }
    const serverMessage = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (typeof serverMessage === "string" && serverMessage.trim()) return serverMessage;
    return friendlyErrorMessage(status);
  }
  return "Mã không tồn tại hoặc lô bán đã bị vô hiệu hoá.";
}
