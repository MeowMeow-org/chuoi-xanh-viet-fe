'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { withNextParam } from '@/lib/authRedirect';

/** Link qua lại giữa đăng nhập và đăng ký, giữ nguyên trang cần quay lại (?next=). */
export default function AuthSwitchLink({
  href,
  children,
}: {
  href: '/login' | '/register';
  children: React.ReactNode;
}) {
  const next = useSearchParams().get('next');
  return (
    <Link
      href={withNextParam(href, next)}
      className='font-semibold text-[hsl(142,65%,34%)] hover:underline'
    >
      {children}
    </Link>
  );
}
