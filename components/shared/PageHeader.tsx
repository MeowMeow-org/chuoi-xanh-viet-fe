"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { BackLink, backLinkClass } from "@/components/shared/BackLink";
import { cn } from "@/lib/utils";

/** Tiêu đề trang dùng chung cho mọi vai trò: một cỡ chữ, một màu, cùng khoảng cách. */
export function PageHeader({
  title,
  description,
  back,
  backLabel = "Quay lại",
  actions,
  className,
  id,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** true = router.back(); chuỗi = đường dẫn trang cha; hoặc hàm tuỳ chỉnh */
  back?: boolean | string | (() => void);
  /** Chữ trên nút quay lại, ví dụ "Quay lại danh sách nông trại" */
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
  /** Giữ id cũ cho tour hướng dẫn bám vào */
  id?: string;
}) {
  const router = useRouter();
  const onBack = typeof back === "function" ? back : () => router.back();

  return (
    <div id={id} className={className}>
      {typeof back === "string" ? (
        <BackLink href={back} className="mb-2">
          {backLabel}
        </BackLink>
      ) : back ? (
        <button
          type="button"
          onClick={onBack}
          className={cn(backLinkClass, "mb-2 cursor-pointer")}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          {backLabel}
        </button>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <div className="mt-1 text-sm text-muted-foreground">{description}</div>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
