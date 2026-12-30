"use client";

import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building2,
  Info,
  MessageCircle,
  MessageSquare,
  Package,
  Star,
} from "lucide-react";

import { formatDateTimeVN, formatRelativeTimeVN } from "@/lib/formatDateTimeVN";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification";

const typeIcon: Record<string, LucideIcon> = {
  order: Package,
  message: MessageCircle,
  review: Star,
  system: Info,
  cooperative: Building2,
  forum: MessageSquare,
};

/** Một dòng thông báo, dùng chung cho khung chuông và trang Thông báo. */
export function NotificationRow({
  notification: n,
  onOpen,
  compact = false,
}: {
  notification: AppNotification;
  onOpen: (n: AppNotification) => void;
  /** Trong khung chuông: cắt bớt chữ */
  compact?: boolean;
}) {
  const Icon = typeIcon[n.type] ?? Bell;
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
        !compact && "sm:px-5 sm:py-4",
        !n.read && "bg-primary/5",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          n.read
            ? "bg-muted text-muted-foreground"
            : "bg-accent text-accent-foreground",
        )}
      >
        <Icon className="size-4.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-sm leading-snug text-foreground",
            n.read ? "font-medium" : "font-semibold",
            compact && "line-clamp-2",
          )}
        >
          {n.title}
        </span>
        {n.content ? (
          <span
            className={cn(
              "mt-0.5 block text-sm leading-snug text-muted-foreground",
              compact && "line-clamp-2",
            )}
          >
            {n.content}
          </span>
        ) : null}
        <time
          dateTime={n.createdAt}
          title={formatDateTimeVN(n.createdAt)}
          className="mt-1 block text-xs text-muted-foreground"
        >
          {formatRelativeTimeVN(n.createdAt)}
        </time>
      </span>
      {!n.read && (
        <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary">
          <span className="sr-only">Chưa đọc</span>
        </span>
      )}
    </button>
  );
}

export type NotificationTab = "all" | "unread";

export function NotificationTabs({
  value,
  onChange,
  className,
}: {
  value: NotificationTab;
  onChange: (tab: NotificationTab) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-1", className)}>
      {(
        [
          ["all", "Tất cả"],
          ["unread", "Chưa đọc"],
        ] as const
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            "h-8 rounded-lg px-3 text-sm font-medium transition-colors max-md:h-10",
            value === key
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-muted",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function NotificationsEmpty({ tab }: { tab: NotificationTab }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Bell className="size-8 text-muted-foreground/60" strokeWidth={1.5} aria-hidden />
      <p className="mt-3 text-sm font-semibold text-foreground">
        {tab === "unread" ? "Bạn đã đọc hết thông báo" : "Chưa có thông báo"}
      </p>
      {tab === "all" && (
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          Khi có tin mới, bạn sẽ thấy ở đây.
        </p>
      )}
    </div>
  );
}
