import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { withNextParam } from '@/lib/authRedirect';
import {
  AUTH_ACCESS_TOKEN_COOKIE,
  AUTH_ROLE_COOKIE,
} from '@/services/auth/constants';

export function proxy(request: NextRequest) {
  const token = request.cookies.get(AUTH_ACCESS_TOKEN_COOKIE)?.value?.trim();
  const role = request.cookies.get(AUTH_ROLE_COOKIE)?.value?.trim();
  if (!token || !role) {
    // Nhớ trang đang mở để đăng nhập xong quay lại đúng chỗ
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(
      new URL(withNextParam('/login', `${pathname}${search}`), request.url),
    );
  }
  return NextResponse.next();
}

/**
 * Các path PUBLIC (không cần login) — không đưa vào matcher:
 * - "/" (landing), "/login", "/register"
 * - "/marketplace", "/shop/:id", "/product/:id", "/forum", "/trace", "/trace/:code", "/trends"
 *
 * Các path còn lại dưới đây bắt buộc login. Role check được thực hiện ở từng
 * layout.tsx tương ứng (vd `(protected)/farmer/layout.tsx`).
 */
export const config = {
  matcher: [
    '/farmer/:path*',
    '/consumer/:path*',
    '/cooperative/:path*',
    '/admin/:path*',
  ],
};
