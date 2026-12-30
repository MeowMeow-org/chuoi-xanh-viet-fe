'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

import { useRegisterMutation } from '@/hooks/useAuth';
import { registerSchema, type RegisterFormData } from '@/schemas/authSchema';
import { FieldError } from '@/components/ui/field-error';

export default function RegisterForm() {
  const { mutate: registerUser, isPending } = useRegisterMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      role: 'farmer',
      password: '',
      confirm_password: '',
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library -- react-hook-form watch; compiler skips this subtree
  const selectedRole = watch('role');

  const onSubmit = (data: RegisterFormData) => registerUser(data);

  const intro =
    selectedRole === 'consumer'
      ? 'Truy xuất nguồn gốc minh bạch, mua nông sản an toàn và kết nối trực tiếp với nông hộ trên nền tảng số.'
      : 'Bắt đầu hành trình truy xuất minh bạch và quản lý mùa vụ trên nền tảng số.';

  return (
    <form
      className='mt-4 space-y-4'
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <div>
        <h1 className='text-2xl font-extrabold leading-tight text-[hsl(150,16%,12%)]'>
          Tạo tài khoản mới.
        </h1>
        <p
          className='mt-2 text-sm leading-relaxed text-[hsl(150,8%,34%)]'
          aria-live='polite'
        >
          {intro}
        </p>
      </div>
      <div className='space-y-3'>
        <div className='space-y-2'>
          <p className='text-xs font-semibold uppercase tracking-wide text-[hsl(150,8%,40%)]'>
            Loại tài khoản
          </p>
          <div
            className='flex rounded-xl border border-[hsl(142,20%,80%)] bg-[hsl(120,25%,97%)] p-1'
            role='group'
            aria-label='Chọn loại tài khoản'
          >
            <button
              type='button'
              onClick={() =>
                setValue('role', 'farmer', { shouldValidate: true })
              }
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                selectedRole === 'farmer'
                  ? 'bg-[hsl(142,71%,45%)] text-white shadow-sm hover:bg-[hsl(142,71%,40%)]'
                  : 'text-[hsl(150,8%,38%)] hover:bg-white/60 hover:text-[hsl(150,16%,20%)]'
              }`}
            >
              Nông hộ
            </button>
            <button
              type='button'
              onClick={() =>
                setValue('role', 'consumer', { shouldValidate: true })
              }
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                selectedRole === 'consumer'
                  ? 'bg-[hsl(142,71%,45%)] text-white shadow-sm hover:bg-[hsl(142,71%,40%)]'
                  : 'text-[hsl(150,8%,38%)] hover:bg-white/60 hover:text-[hsl(150,16%,20%)]'
              }`}
            >
              Người tiêu dùng
            </button>
          </div>
          <FieldError message={errors.role?.message} />
        </div>

        <div className='space-y-1.5'>
          <input
            type='text'
            placeholder='Họ và tên'
            autoComplete='name'
            className='w-full rounded-xl border border-[hsl(142,20%,80%)] bg-white px-4 py-3 text-sm text-[hsl(150,16%,12%)] placeholder:text-[hsl(150,6%,55%)] outline-none focus:border-[hsl(142,71%,45%)] focus:ring-2 focus:ring-[hsl(142,71%,45%)]/20 aria-invalid:border-[hsl(0,72%,55%)] aria-invalid:bg-[hsl(0,80%,99%)] aria-invalid:focus:ring-[hsl(0,72%,55%)]/15'
            aria-invalid={errors.full_name ? true : undefined}
            {...register('full_name')}
          />
          <FieldError message={errors.full_name?.message} />
        </div>

        <div className='space-y-1.5'>
          <input
            type='email'
            placeholder='Email'
            autoComplete='email'
            className='w-full rounded-xl border border-[hsl(142,20%,80%)] bg-white px-4 py-3 text-sm text-[hsl(150,16%,12%)] placeholder:text-[hsl(150,6%,55%)] outline-none focus:border-[hsl(142,71%,45%)] focus:ring-2 focus:ring-[hsl(142,71%,45%)]/20 aria-invalid:border-[hsl(0,72%,55%)] aria-invalid:bg-[hsl(0,80%,99%)] aria-invalid:focus:ring-[hsl(0,72%,55%)]/15'
            aria-invalid={errors.email ? true : undefined}
            {...register('email')}
          />
          <FieldError message={errors.email?.message} />
        </div>

        <div className='space-y-1.5'>
          <input
            type='tel'
            placeholder='Số điện thoại'
            autoComplete='tel'
            className='w-full rounded-xl border border-[hsl(142,20%,80%)] bg-white px-4 py-3 text-sm text-[hsl(150,16%,12%)] placeholder:text-[hsl(150,6%,55%)] outline-none focus:border-[hsl(142,71%,45%)] focus:ring-2 focus:ring-[hsl(142,71%,45%)]/20 aria-invalid:border-[hsl(0,72%,55%)] aria-invalid:bg-[hsl(0,80%,99%)] aria-invalid:focus:ring-[hsl(0,72%,55%)]/15'
            aria-invalid={errors.phone ? true : undefined}
            {...register('phone')}
          />
          <FieldError message={errors.phone?.message} />
        </div>

        <div className='space-y-1.5'>
          <div className='relative'>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder='Mật khẩu'
              autoComplete='new-password'
              className='w-full rounded-xl border border-[hsl(142,20%,80%)] bg-white px-4 py-3 pr-11 text-sm text-[hsl(150,16%,12%)] placeholder:text-[hsl(150,6%,55%)] outline-none focus:border-[hsl(142,71%,45%)] focus:ring-2 focus:ring-[hsl(142,71%,45%)]/20 aria-invalid:border-[hsl(0,72%,55%)] aria-invalid:bg-[hsl(0,80%,99%)] aria-invalid:focus:ring-[hsl(0,72%,55%)]/15'
              aria-invalid={errors.password ? true : undefined}
              {...register('password')}
            />
            <button
              type='button'
              tabIndex={-1}
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
              className='absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-3 text-[hsl(150,8%,40%)] hover:text-[hsl(150,14%,20%)]'
            >
              {showPassword ? (
                <Eye className='h-4 w-4' />
              ) : (
                <EyeOff className='h-4 w-4' />
              )}
            </button>
          </div>
          <FieldError message={errors.password?.message} />
        </div>

        <div className='space-y-1.5'>
          <div className='relative'>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder='Xác nhận mật khẩu'
              autoComplete='new-password'
              className='w-full rounded-xl border border-[hsl(142,20%,80%)] bg-white px-4 py-3 pr-11 text-sm text-[hsl(150,16%,12%)] placeholder:text-[hsl(150,6%,55%)] outline-none focus:border-[hsl(142,71%,45%)] focus:ring-2 focus:ring-[hsl(142,71%,45%)]/20 aria-invalid:border-[hsl(0,72%,55%)] aria-invalid:bg-[hsl(0,80%,99%)] aria-invalid:focus:ring-[hsl(0,72%,55%)]/15'
              aria-invalid={errors.confirm_password ? true : undefined}
              {...register('confirm_password')}
            />
            <button
              type='button'
              tabIndex={-1}
              onClick={() => setShowConfirmPassword((current) => !current)}
              aria-label={
                showConfirmPassword
                  ? 'Hiện xác nhận mật khẩu'
                  : 'Ẩn xác nhận mật khẩu'
              }
              className='absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-3 text-[hsl(150,8%,40%)] hover:text-[hsl(150,14%,20%)]'
            >
              {showConfirmPassword ? (
                <Eye className='h-4 w-4' />
              ) : (
                <EyeOff className='h-4 w-4' />
              )}
            </button>
          </div>
          <FieldError message={errors.confirm_password?.message} />
        </div>

        <button
          type='submit'
          disabled={isPending}
          className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(142,71%,45%)] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[hsl(142,71%,40%)] disabled:cursor-not-allowed disabled:opacity-70'
        >
          {isPending && <Loader2 className='h-4 w-4 animate-spin' />}
          {isPending ? 'Đang đăng ký...' : 'Đăng ký'}
        </button>
      </div>
    </form>
  );
}
