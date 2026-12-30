"use client";

import { useState } from "react";
import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

/** Ảnh sản phẩm / gian hàng: thiếu ảnh hoặc ảnh lỗi thì hiện hình lá thay cho icon ảnh vỡ. */
export function ProductImage({
  src,
  alt,
  className,
  iconClassName,
  eager = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
  eager?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-primary/5",
          className,
        )}
      >
        <Leaf
          className={cn("h-10 max-h-1/2 w-10 max-w-1/2 text-primary/30", iconClassName)}
          aria-hidden
        />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- URL ảnh từ API
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailedSrc(src)}
      className={cn("h-full w-full bg-primary/5 object-cover", className)}
    />
  );
}
