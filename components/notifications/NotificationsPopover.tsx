"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

import {
  NotificationRow,
  NotificationTabs,
  NotificationsEmpty,
  type NotificationTab,
} from "@/components/notifications/NotificationRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification";

export function NotificationsPopover({
  variant = "consumer",
  viewAllHref,
  unreadCount,
  triggerClassName,
}: {
  variant?: "consumer" | "farmer" | "cooperative" | "admin";
  viewAllHref: string;
  unreadCount: number;
  /** className cho nút chuông (kích thước / hover) */
  triggerClassName?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationTab>("all");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const { data, isLoading, isError, refetch } = useNotificationsQuery({
    limit: 25,
    unreadOnly: tab === "unread",
  });
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const items: AppNotification[] = data?.items ?? [];
  const unreadTotal = data?.meta.unreadTotal ?? 0;

  useEffect(() => {
    if (!open) return;
    void refetch();
  }, [open, tab, refetch]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleOpenItem = (n: AppNotification) => {
    if (!n.read) markReadMutation.mutate(n.id);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <div ref={rootRef} className="relative">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"
        }
        title="Thông báo"
        className={cn("relative h-9 w-9", triggerClassName)}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className={variant === "consumer" ? "h-4 w-4" : "size-5"} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-0.5 text-[10px] font-semibold tabular-nums text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {open ? (
        <div
          className="fixed inset-x-2 top-14 z-100 mt-1.5 flex max-h-[min(70dvh,32rem)] flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg md:absolute md:left-auto md:right-0 md:top-full md:w-96"
          role="dialog"
          aria-label="Thông báo"
        >
          <div className="shrink-0 border-b px-4 pb-2.5 pt-3">
            <div className="flex min-h-8 items-center justify-between gap-2">
              <h2 className="text-base font-bold leading-tight">Thông báo</h2>
              {unreadTotal > 0 && (
                <button
                  type="button"
                  className="text-sm font-medium text-[hsl(142,71%,28%)] underline-offset-4 hover:underline disabled:opacity-50"
                  disabled={markAllMutation.isPending}
                  onClick={() => markAllMutation.mutate()}
                >
                  Đọc hết
                </button>
              )}
            </div>
            <NotificationTabs value={tab} onChange={setTab} className="-ml-1 mt-1.5" />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {isLoading ? (
              <div className="space-y-4 p-4" role="status" aria-label="Đang tải thông báo">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2 pt-1">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                Không tải được thông báo.{" "}
                <button
                  type="button"
                  className="font-medium text-foreground underline underline-offset-4"
                  onClick={() => refetch()}
                >
                  Thử lại
                </button>
              </p>
            ) : items.length === 0 ? (
              <NotificationsEmpty tab={tab} />
            ) : (
              <ul className="divide-y">
                {items.map((n) => (
                  <li key={n.id}>
                    <NotificationRow notification={n} onOpen={handleOpenItem} compact />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href={viewAllHref}
            onClick={() => setOpen(false)}
            className="flex h-11 shrink-0 items-center justify-center border-t text-sm font-medium text-[hsl(142,71%,28%)] transition-colors hover:bg-muted"
          >
            Xem tất cả
          </Link>
        </div>
      ) : null}
    </div>
  );
}
