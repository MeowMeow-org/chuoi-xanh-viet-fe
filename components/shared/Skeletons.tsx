import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Vùng đang tải: báo cho trình đọc màn hình một lần, phần hình chỉ để nhìn. */
function LoadingRegion({
  label = "Đang tải",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

/** Lưới thẻ số liệu (tổng quan). */
export function StatCardsSkeleton({
  count = 4,
  className,
  label,
}: {
  count?: number;
  className?: string;
  label?: string;
}) {
  return (
    <LoadingRegion label={label} className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
          <Skeleton className="mt-4 h-8 w-16" />
          <Skeleton className="mt-3 h-3 w-40 max-w-full" />
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Danh sách thẻ (đơn hàng, gian hàng, hội thoại…). */
export function ListSkeleton({
  rows = 4,
  avatar = false,
  className,
  label,
}: {
  rows?: number;
  avatar?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <LoadingRegion label={label} className={cn("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
        >
          {avatar && <Skeleton className="h-10 w-10 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3 min-w-32" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Lưới thẻ sản phẩm (chợ, gian hàng). */
export function ProductGridSkeleton({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <LoadingRegion
      label="Đang tải sản phẩm"
      className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", className)}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Bảng: hàng tiêu đề + các hàng dữ liệu. */
export function TableSkeleton({
  rows = 6,
  cols = 5,
  className,
  label,
}: {
  rows?: number;
  cols?: number;
  className?: string;
  label?: string;
}) {
  return (
    <LoadingRegion label={label} className={cn("space-y-3 p-4", className)}>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className={cn("h-4", r === 0 ? "w-2/3 opacity-70" : "w-full")} />
          ))}
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Khối nội dung chung (biểu đồ, bảng tổng hợp). */
export function BlockSkeleton({ className, label }: { className?: string; label?: string }) {
  return (
    <LoadingRegion label={label} className={cn("rounded-xl border border-border bg-card p-5 shadow-sm", className)}>
      <Skeleton className="h-5 w-48" />
      <Skeleton className="mt-3 h-3 w-72 max-w-full" />
      <Skeleton className="mt-6 h-40 w-full" />
    </LoadingRegion>
  );
}
