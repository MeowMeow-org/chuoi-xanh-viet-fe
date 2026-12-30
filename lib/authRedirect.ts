/** Các trang vào rồi mới đăng nhập: không quay lại chúng sau khi đăng nhập xong. */
const AUTH_PATHS = ["/login", "/register"];

/**
 * Lọc giá trị `?next=` (đã được URLSearchParams giải mã): chỉ nhận đường dẫn trong web,
 * chặn chuyển hướng ra ngoài kể cả dạng `//host` và `/\host`.
 */
export function sanitizeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/")) return null;
  const base = "http://internal.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return null;
    if (AUTH_PATHS.includes(url.pathname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/** Gắn `?next=` vào link đăng nhập / đăng ký; bỏ qua nếu không có trang hợp lệ để quay lại. */
export function withNextParam(href: string, next: string | null | undefined): string {
  const safe = sanitizeNext(next);
  return safe && safe !== "/" ? `${href}?next=${encodeURIComponent(safe)}` : href;
}

/** Link đăng nhập nhớ trang đang mở — chỉ gọi ở trình duyệt. */
export function loginUrlForCurrentPage(): string {
  const { pathname, search } = window.location;
  return withNextParam("/login", `${pathname}${search}`);
}
