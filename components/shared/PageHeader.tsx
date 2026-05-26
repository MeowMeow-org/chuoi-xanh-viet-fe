"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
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
  /** Nhãn đọc cho nút quay lại, ví dụ "Quay lại danh sách nông trại" */
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
  /** Giữ id cũ cho tour hướng dẫn bám vào */
  id?: string;
}) {
  const router = useRouter();
  const onBack = typeof back === "function" ? back : () => router.back();

  return (
    <div id={id} className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {typeof back === "string" ? (
          <Link
            href={back}
            aria-label={backLabel}
            title={backLabel}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon-lg" }),
              "-ml-1 shrink-0 rounded-full",
            )}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        ) : back ? (
          <Button
            variant="ghost"
            size="icon-lg"
            onClick={onBack}
            aria-label={backLabel}
            title={backLabel}
            className="-ml-1 shrink-0 rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <div className="mt-1 text-sm text-muted-foreground">{description}</div>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
