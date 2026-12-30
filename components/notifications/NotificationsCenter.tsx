"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  NotificationRow,
  NotificationTabs,
  NotificationsEmpty,
  type NotificationTab,
} from "@/components/notifications/NotificationRow";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ListSkeleton } from "@/components/shared/Skeletons";
import { Button } from "@/components/ui/button";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification";

export function NotificationsCenter({
  subtitle,
  className,
}: {
  /** Dòng mô tả dưới tiêu đề (VD: HTX) */
  subtitle?: string | null;
  className?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<NotificationTab>("all");
  const { data, isLoading, isError, refetch } = useNotificationsQuery({
    limit: 50,
    unreadOnly: tab === "unread",
  });
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const items: AppNotification[] = data?.items ?? [];
  const unreadTotal = data?.meta.unreadTotal ?? 0;

  const handleOpen = (n: AppNotification) => {
    if (!n.read) markReadMutation.mutate(n.id);
    if (n.link) router.push(n.link);
  };

  return (
    <div className={cn("container py-6 pb-24 md:pb-10", className)}>
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Thông báo" description={subtitle} />

        <div className="mb-3 mt-4 flex min-h-10 items-center justify-between gap-2">
          <NotificationTabs value={tab} onChange={setTab} className="-ml-1" />
          {unreadTotal > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
            >
              Đánh dấu đã đọc hết
            </Button>
          )}
        </div>

        {isLoading ? (
          <ListSkeleton rows={5} avatar label="Đang tải thông báo" />
        ) : isError ? (
          <ErrorState
            message="Không tải được thông báo."
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            {items.length === 0 ? (
              <NotificationsEmpty tab={tab} />
            ) : (
              <ul className="divide-y">
                {items.map((n) => (
                  <li key={n.id}>
                    <NotificationRow notification={n} onOpen={handleOpen} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
