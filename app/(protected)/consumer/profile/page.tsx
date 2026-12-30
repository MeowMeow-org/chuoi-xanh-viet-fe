"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  LogOut,
  MessageSquare,
  Package,
} from "lucide-react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { BlockSkeleton } from "@/components/shared/Skeletons";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useChangePasswordMutation,
  useLogoutMutation,
  useMeQuery,
  usePatchMeMutation,
} from "@/hooks/useAuth";
import { roleLabel } from "@/lib/roleLabel";

const LINKS = [
  { href: "/consumer/orders", label: "Đơn hàng của tôi", icon: Package },
  { href: "/consumer/messages", label: "Tin nhắn", icon: MessageSquare },
  { href: "/consumer/notifications", label: "Thông báo", icon: Bell },
];

const cardClass = "rounded-xl border bg-card shadow-sm";

export default function ConsumerProfilePage() {
  const { data: me, isLoading, isError, refetch } = useMeQuery();
  const { mutate: logout, isPending: isLoggingOut } = useLogoutMutation();

  return (
    <ConsumerLayout>
      <div className="container py-6 pb-24 md:pb-10">
        <div className="mx-auto max-w-4xl">
          <PageHeader title="Tài khoản" className="mb-4" />

          {isLoading ? (
            <BlockSkeleton label="Đang tải hồ sơ" />
          ) : isError || !me ? (
            <ErrorState
              message="Không tải được hồ sơ."
              onRetry={() => void refetch()}
            />
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6">
              <div className={`${cardClass} overflow-hidden`}>
                <div className="flex items-center gap-4 p-5 md:flex-col md:px-4 md:py-6 md:text-center">
                  <UserAvatar
                    name={me.fullName}
                    src={me.avatarUrl}
                    className="size-16 text-2xl md:size-20 md:text-3xl"
                  />
                  <div className="min-w-0 md:w-full">
                    <p className="wrap-anywhere text-lg font-bold leading-snug">
                      {me.fullName}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {roleLabel(me.role)}
                    </p>
                  </div>
                </div>
                <nav aria-label="Mục của tôi" className="border-t p-2">
                  {LINKS.map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted"
                    >
                      <Icon className="size-4.5 text-muted-foreground" aria-hidden />
                      <span className="flex-1">{label}</span>
                      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={() => logout()}
                    disabled={isLoggingOut}
                    className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                  >
                    <LogOut className="size-4.5" aria-hidden />
                    {isLoggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
                  </button>
                </nav>
              </div>

              <div className="space-y-4 md:space-y-6">
                <ProfileForm me={me} />
                <PasswordForm />
              </div>
            </div>
          )}
        </div>
      </div>
    </ConsumerLayout>
  );
}

function ProfileForm({
  me,
}: {
  me: { fullName: string; phone?: string | null; email?: string | null };
}) {
  const patchMutation = usePatchMeMutation();
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [phoneOverride, setPhoneOverride] = useState<string | null>(null);

  const name = nameOverride ?? me.fullName ?? "";
  const phone = phoneOverride ?? me.phone ?? "";
  const nextName = name.trim();
  const nextPhone = phone.trim();
  const changed = nextName !== me.fullName || nextPhone !== (me.phone ?? "");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextName || !nextPhone || !changed) return;
    const payload: { fullName?: string; phone?: string } = {};
    if (nextName !== me.fullName) payload.fullName = nextName;
    if (nextPhone !== me.phone) payload.phone = nextPhone;
    patchMutation.mutate(payload, {
      onSuccess: () => {
        setNameOverride(null);
        setPhoneOverride(null);
      },
    });
  };

  return (
    <form onSubmit={save} noValidate className={`${cardClass} p-5 md:p-6`}>
      <h2 className="text-base font-semibold">Thông tin cá nhân</h2>
      <div className="mt-4 grid gap-x-4 gap-y-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Họ tên</Label>
          <Input
            id="name"
            autoComplete="name"
            value={name}
            aria-invalid={!nextName || undefined}
            aria-describedby={!nextName ? "name-error" : undefined}
            onChange={(e) => setNameOverride(e.target.value)}
          />
          <FieldError
            id="name-error"
            message={nextName ? "" : "Vui lòng nhập họ tên"}
          />
        </div>
        <div>
          <Label htmlFor="phone">Số điện thoại</Label>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            aria-invalid={!nextPhone || undefined}
            aria-describedby={!nextPhone ? "phone-error" : undefined}
            onChange={(e) => setPhoneOverride(e.target.value)}
          />
          <FieldError
            id="phone-error"
            message={nextPhone ? "" : "Vui lòng nhập số điện thoại"}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            className="bg-muted text-muted-foreground"
            value={me.email ?? ""}
            readOnly
            aria-describedby="email-hint"
          />
          <p id="email-hint" className="mt-1 text-xs text-muted-foreground">
            Email dùng để đăng nhập nên không đổi được ở đây.
          </p>
        </div>
      </div>
      <Button
        type="submit"
        size="lg"
        className="mt-5"
        disabled={patchMutation.isPending || !nextName || !nextPhone || !changed}
      >
        {patchMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const mutation = useChangePasswordMutation();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm !== "" && next !== confirm;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = current.trim();
    const n = next.trim();
    const cf = confirm.trim();
    if (!c || !n || n !== cf) return;
    mutation.mutate(
      { currentPassword: c, newPassword: n, confirm_password: cf },
      {
        onSuccess: () => {
          setCurrent("");
          setNext("");
          setConfirm("");
        },
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className={`${cardClass} p-5 md:p-6`}>
      <h2 className="text-base font-semibold">Đổi mật khẩu</h2>
      <div className="mt-4 grid gap-x-4 gap-y-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="cur-pw">Mật khẩu hiện tại</Label>
          <Input
            id="cur-pw"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="new-pw">Mật khẩu mới</Label>
          <Input
            id="new-pw"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="cf-pw">Nhập lại mật khẩu mới</Label>
          <Input
            id="cf-pw"
            type="password"
            autoComplete="new-password"
            value={confirm}
            aria-invalid={mismatch || undefined}
            aria-describedby={mismatch ? "cf-pw-error" : undefined}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <FieldError
            id="cf-pw-error"
            message={mismatch ? "Hai mật khẩu chưa giống nhau" : ""}
          />
        </div>
      </div>
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className="mt-5"
        disabled={
          mutation.isPending || !current.trim() || !next.trim() || next !== confirm
        }
      >
        {mutation.isPending ? "Đang cập nhật…" : "Đổi mật khẩu"}
      </Button>
    </form>
  );
}
