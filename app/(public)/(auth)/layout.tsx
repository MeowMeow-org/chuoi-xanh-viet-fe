'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf, MapPin, Shield, QrCode } from 'lucide-react';

const features = [
  { icon: QrCode, text: 'Quét mã QR để truy xuất ngay' },
  { icon: Shield, text: 'Dữ liệu được lưu trên blockchain Sepolia' },
  { icon: MapPin, text: 'Bản đồ nguồn gốc theo vùng địa lý' },
];

const footerLinks = [
  { href: '/', label: 'Trang chủ' },
  { href: '/marketplace', label: 'Chợ nông sản' },
  { href: '/forum', label: 'Diễn đàn' },
  { href: '/truy-xuat', label: 'Truy xuất nguồn gốc' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const pageLabel = pathname === '/login' ? 'Đăng nhập' : 'Đăng ký';

  return (
    <div className='flex min-h-screen flex-col bg-white'>
      {/* ── Header ── */}
      {/* Cùng chiều cao, khung 1280px và logo với header chung (ConsumerLayout). */}
      <header className='sticky top-0 z-50 shrink-0 border-b bg-card/95 backdrop-blur'>
        <div className='container flex h-14 items-center'>
          <Link href='/' className='flex items-center gap-2 transition hover:opacity-80'>
            <span className='gradient-green flex items-center justify-center rounded-lg p-1.5'>
              <Leaf className='h-5 w-5 text-white' />
            </span>
            <span className='whitespace-nowrap text-lg font-bold leading-none text-foreground'>
              Chuỗi Xanh Việt
            </span>
          </Link>
          <div className='mx-4 h-5 w-px bg-border' />
          <span className='text-base font-semibold text-primary'>{pageLabel}</span>
        </div>
      </header>

      {/* ── Main ── */}
      <main className='relative flex flex-1 items-center overflow-y-auto'>
        {/* Background image */}
        <div className='absolute inset-0'>
          <Image
            src='/images/bg-01.jpg'
            alt=''
            fill
            className='pointer-events-none object-cover'
            priority
          />
          <div className='absolute inset-0 bg-black/30' />
        </div>

        <div className='relative z-10 mx-auto flex w-full max-w-6xl items-center justify-end px-4 py-8 sm:px-8'>
          {/* Left branding — desktop only */}
          <div className='mr-12 hidden flex-1 flex-col gap-6 text-white lg:flex'>
            <div>
              <p className='mb-2 text-sm font-semibold uppercase tracking-widest text-[hsl(142,60%,72%)]'>
                Nền tảng nông nghiệp minh bạch
              </p>
              <h1 className='text-4xl font-extrabold leading-tight drop-shadow-md'>
                Truy xuất nguồn gốc
                <br />
                từ vườn đến bàn ăn.
              </h1>
            </div>
            <p className='max-w-sm text-base leading-relaxed text-white/80'>
              Kết nối nông hộ, hợp tác xã và người tiêu dùng — mọi lô hàng đều
              minh bạch và có thể xác minh.
            </p>
            <div className='mt-1 flex flex-col gap-3'>
              {features.map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className='flex items-center gap-3 text-sm text-white/90'
                >
                  <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15'>
                    <Icon className='h-4 w-4' />
                  </div>
                  {text}
                </div>
              ))}
            </div>
          </div>

          {/* Form card */}
          <div className='w-full max-w-sm shrink-0 sm:max-w-md lg:w-[420px] lg:max-w-none'>
            {children}
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className='shrink-0 border-t bg-muted/40 py-4'>
        <div className='container flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground'>
          <div className='flex flex-wrap items-center gap-x-5 gap-y-2'>
            {footerLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className='transition hover:text-primary'
              >
                {label}
              </Link>
            ))}
          </div>
          <p>© 2026 Chuỗi Xanh Việt. Nền tảng nông nghiệp minh bạch.</p>
        </div>
      </footer>
    </div>
  );
}
