"use client";

import Link from "next/link";
import { Inbox, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { cooperativeMembershipQueryKeys } from "@/hooks/useCooperativeMemberships";
import { cooperativeService } from "@/services/cooperative/cooperativeService";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCardsSkeleton } from "@/components/shared/Skeletons";

export default function CooperativeDashboardPage() {
  const pendingQuery = useQuery({
    queryKey: [...cooperativeMembershipQueryKeys.all, "count", "pending"],
    queryFn: () =>
      cooperativeService.getMyMemberships({
        status: "pending",
        page: 1,
        limit: 1,
      }),
  });

  const approvedQuery = useQuery({
    queryKey: [...cooperativeMembershipQueryKeys.all, "count", "approved"],
    queryFn: () =>
      cooperativeService.getMyMemberships({
        status: "approved",
        page: 1,
        limit: 1,
      }),
  });

  const pendingMeta = pendingQuery.data;
  const approvedMeta = approvedQuery.data;
  const pendingCount = pendingMeta?.meta.total ?? 0;
  const householdCount = approvedMeta?.meta.total ?? 0;
  const loading = pendingQuery.isLoading || approvedQuery.isLoading;
  const failed = pendingQuery.isError || approvedQuery.isError;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
      <PageHeader
        title="Tổng quan"
        description="Theo dõi nông hộ thuộc HTX và xử lý hồ sơ đăng ký chờ duyệt."
      />

      {loading ? (
        <StatCardsSkeleton count={2} className="xl:grid-cols-2" label="Đang tải số liệu HTX" />
      ) : failed ? (
        <ErrorState
          message="Không tải được số liệu nông hộ và yêu cầu."
          onRetry={() => {
            void pendingQuery.refetch();
            void approvedQuery.refetch();
          }}
        />
      ) : (
      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/cooperative/households"
          className="group rounded-2xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm transition-colors hover:border-[hsl(142,50%,70%)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[hsl(150,5%,45%)]">Nông hộ trong HTX</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[hsl(150,10%,18%)]">
                {householdCount}
              </p>
              <p className="mt-2 text-xs font-medium text-[hsl(142,58%,32%)]">
                Xem danh sách →
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[hsl(142,71%,45%)]/12 text-[hsl(142,71%,40%)] transition group-hover:bg-[hsl(142,71%,45%)]/20">
              <Users className="h-5 w-5" />
            </span>
          </div>
        </Link>

        <Link
          href="/cooperative/requests"
          className="group rounded-2xl border border-[hsl(142,15%,88%)] bg-white p-5 shadow-sm transition-colors hover:border-[hsl(142,50%,70%)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[hsl(150,5%,45%)]">Yêu cầu chờ duyệt</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-[hsl(150,10%,18%)]">
                {pendingCount}
              </p>
              <p className="mt-2 text-xs font-medium text-[hsl(142,58%,32%)]">
                Xử lý hồ sơ →
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[hsl(142,71%,45%)]/12 text-[hsl(142,71%,40%)] transition group-hover:bg-[hsl(142,71%,45%)]/20">
              <Inbox className="h-5 w-5" />
            </span>
          </div>
        </Link>
      </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex items-center rounded-lg border border-[hsl(142,20%,80%)] bg-white px-4 py-2 text-sm font-semibold text-[hsl(150,10%,22%)] transition hover:bg-[hsl(120,20%,96%)]"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
