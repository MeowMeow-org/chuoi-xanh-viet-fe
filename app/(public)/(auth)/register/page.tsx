import { Suspense } from 'react';

import AuthSwitchLink from '@/components/auth/AuthSwitchLink';
import RegisterForm from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  return (
    <div className='w-full rounded-2xl border border-[hsl(142,20%,85%)] bg-white/95 p-6 shadow-xl ring-1 ring-black/5 backdrop-blur-sm sm:p-8'>
      <Suspense
        fallback={
          <div className='mt-4 text-sm text-[hsl(150,8%,45%)]'>
            Đang tải biểu mẫu…
          </div>
        }
      >
        <RegisterForm />
      </Suspense>

      <p className='mt-4 text-center text-sm text-[hsl(150,8%,34%)]'>
        Đã có tài khoản?{' '}
        <Suspense fallback={<span className='font-semibold'>Đăng nhập ngay</span>}>
          <AuthSwitchLink href='/login'>Đăng nhập ngay</AuthSwitchLink>
        </Suspense>
      </p>
    </div>
  );
}
