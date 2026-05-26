"use client";

import { AlertTriangle, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Lỗi tải dữ liệu: nói rõ điều gì không tải được và cho thử lại. */
export function ErrorState({
  message = "Không tải được dữ liệu.",
  hint = "Kiểm tra kết nối mạng rồi thử lại.",
  onRetry,
  className,
}: {
  message?: React.ReactNode;
  hint?: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center",
        className,
      )}
    >
      <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
      <p className="text-sm font-semibold text-destructive">{message}</p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      {onRetry && (
        <Button variant="outline" size="lg" className="mt-1" onClick={onRetry}>
          <RotateCw className="h-4 w-4" />
          Thử lại
        </Button>
      )}
    </div>
  );
}
