import {
  AuthResponse,
  LoginPayload,
  normalizeAuthRole,
  PatchMePayload,
  RegisterPayload,
  User,
} from '@/services/auth';
import { authService } from '@/services/auth/authService';
import { clearAuthCookies, saveAuthCookies } from '@/services/auth/storage';
import { useAuthStore } from '@/store/useAuthStore';
import { sanitizeNext } from '@/lib/authRedirect';
import { toast } from '@/components/ui/toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';

const resolveRoleRoute = (role: string | undefined): string | null => {
  const normalizedRole = normalizeAuthRole(role);

  if (normalizedRole === 'admin') return '/admin';
  if (normalizedRole === 'farmer') return '/farmer';
  if (normalizedRole === 'consumer') return '/consumer';
  if (normalizedRole === 'cooperative') return '/cooperative';

  return null;
};

/** Về trang trong `?next=` nếu có, không thì về trang chủ của vai trò. */
const resolveDestination = (next: string | null, role: string | undefined) =>
  sanitizeNext(next) ?? resolveRoleRoute(role) ?? '/';

export const useRegisterMutation = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();

  return useMutation<AuthResponse, Error, RegisterPayload>({
    mutationFn: (data) => authService.register(data),

    onSuccess: (res) => {
      setAuth({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      saveAuthCookies({ accessToken: res.accessToken, role: res.user.role });
      toast.success('Đăng ký thành công');
      router.replace(resolveDestination(searchParams.get('next'), res.user.role));
    },
    onError: () => {},
  });
};

export const useLoginMutation = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();

  return useMutation<AuthResponse, Error, LoginPayload>({
    mutationFn: (data) => authService.login(data),
    onSuccess: (res) => {
      setAuth({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      saveAuthCookies({ accessToken: res.accessToken, role: res.user.role });
      toast.success('Đăng nhập thành công');
      router.replace(resolveDestination(searchParams.get('next'), res.user.role));
    },
    onError: () => {},
  });
};

export const useLogoutMutation = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { clearAuth } = useAuthStore();

  return useMutation<void, Error, void>({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      clearAuth();
      void useAuthStore.persist.clearStorage();
      clearAuthCookies();
      queryClient.removeQueries();
      router.replace('/');
      toast.success('Đăng xuất thành công');
    },
    onError: () => {},
  });
};

export const authQueryKeys = {
  me: ['auth', 'me'] as const,
};

export const useMeQuery = (enabled = true) => {
  return useQuery({
    queryKey: authQueryKeys.me,
    queryFn: () => authService.getMe(),
    enabled,
  });
};

export const usePatchMeMutation = () => {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((s) => s.setAuth);

  return useMutation<User, Error, PatchMePayload>({
    mutationFn: (payload) => authService.patchMe(payload),
    onSuccess: (user) => {
      const { accessToken, refreshToken } = useAuthStore.getState();
      setAuth({
        accessToken,
        refreshToken,
        user,
      });
      void queryClient.invalidateQueries({ queryKey: authQueryKeys.me });
      toast.success('Đã cập nhật hồ sơ');
    },
    onError: () => {},
  });
};

export type TelegramLinkResponse = {
  deepLink: string;
  expiresInSeconds: number;
};

export const useRequestTelegramLinkMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<TelegramLinkResponse, Error, void>({
    mutationFn: () => authService.requestTelegramLink(),
    onSuccess: async (data) => {
      /**
       * Dùng `location.href` để trình duyệt/OS mở app Telegram ổn định hơn (nhất là mobile).
       */
      if (typeof window !== "undefined") {
        window.location.href = data.deepLink;
      }
      toast.success(
        `Đã mở Telegram. Trong Telegram bấm «Start». Link hiệu lực ~${Math.floor(data.expiresInSeconds / 60)} phút.`,
      );
      await queryClient.invalidateQueries({ queryKey: authQueryKeys.me });
    },
    onError: () => {},
  });
};

export const useChangePasswordMutation = () => {
  return useMutation<
    void,
    Error,
    { currentPassword: string; newPassword: string; confirm_password: string }
  >({
    mutationFn: (payload) => authService.changePassword(payload),
    onSuccess: () => {
      toast.success('Đã đổi mật khẩu');
    },
    onError: () => {},
  });
};
