"use client";

import Link from "next/link";
import { ShoppingCart, UserPlus, Users } from "lucide-react";

import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCardsSkeleton } from "@/components/shared/Skeletons";

import { useAdminDashboardSummaryQuery } from "@/hooks/useAdmin";
import {
  ADMIN_ROLE_LABEL,
  ADMIN_STATUS_LABEL,
  type AdminUserRole,
} from "@/services/admin";

const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};

export default function AdminPage() {
  const { data, isLoading, isError, refetch } = useAdminDashboardSummaryQuery();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
        <PageHeader
          title="Tổng quan"
          description="Số liệu cập nhật từ hệ thống: người dùng, đơn hàng và hoạt động vận hành."
        />
        <p className="-mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <Link
              href="/admin/users"
              className="font-medium text-[hsl(142,71%,38%)] underline-offset-2 hover:underline"
            >
              Quản lý người dùng
            </Link>
            <Link
              href="/admin/broadcast"
              className="font-medium text-[hsl(142,71%,38%)] underline-offset-2 hover:underline"
            >
              Gửi thông báo hệ thống
            </Link>
            <Link
              href="/admin/audit-logs"
              className="font-medium text-[hsl(142,71%,38%)] underline-offset-2 hover:underline"
            >
              Audit logs
            </Link>
        </p>

        {isLoading && (
          <StatCardsSkeleton count={3} className="lg:grid-cols-3 xl:grid-cols-3" label="Đang tải số liệu tổng quan" />
        )}

        {isError && (
          <ErrorState
            message="Không tải được dữ liệu tổng quan."
            onRetry={() => void refetch()}
          />
        )}

        {data && !isLoading && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <article className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[hsl(150,5%,45%)]">
                  <Users className="h-4 w-4" />
                  <p className="text-sm">Tổng người dùng</p>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">{data.users.total}</p>
              </article>
              <article className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[hsl(150,5%,45%)]">
                  <UserPlus className="h-4 w-4" />
                  <p className="text-sm">Người dùng mới (7 ngày)</p>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">{data.last7Days.newUsers}</p>
              </article>
              <article className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[hsl(150,5%,45%)]">
                  <ShoppingCart className="h-4 w-4" />
                  <p className="text-sm">Đơn mới (7 ngày)</p>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">{data.last7Days.newOrders}</p>
              </article>
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold">Người dùng theo vai trò</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {(
                    Object.entries(data.users.byRole) as [AdminUserRole, number][]
                  ).map(([role, count]) => (
                    <li
                      key={role}
                      className="flex justify-between border-b border-[hsl(120,10%,94%)] py-2 last:border-0"
                    >
                      <span className="text-[hsl(150,5%,45%)]">{ADMIN_ROLE_LABEL[role]}</span>
                      <span className="font-semibold tabular-nums">{count}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold">Người dùng theo trạng thái</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {(
                    Object.entries(data.users.byStatus) as [
                      keyof typeof ADMIN_STATUS_LABEL,
                      number,
                    ][]
                  ).map(([status, count]) => (
                    <li
                      key={status}
                      className="flex justify-between border-b border-[hsl(120,10%,94%)] py-2 last:border-0"
                    >
                      <span className="text-[hsl(150,5%,45%)]">{ADMIN_STATUS_LABEL[status]}</span>
                      <span className="font-semibold tabular-nums">{count}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="rounded-xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">Đơn hàng theo trạng thái</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(data.orders.byStatus).map(([status, count]) => (
                  <li
                    key={status}
                    className="flex justify-between rounded-lg bg-[hsl(120,15%,97%)] px-3 py-2 text-sm"
                  >
                    <span>{ORDER_STATUS_LABEL[status] ?? status}</span>
                    <span className="font-semibold tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        <div>
          <Link
            href="/"
            className="inline-flex items-center rounded-lg bg-[hsl(142,71%,45%)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
          >
            Về trang chủ
          </Link>
        </div>
    </div>
  );
}
