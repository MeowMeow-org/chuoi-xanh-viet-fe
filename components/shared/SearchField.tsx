import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Ô tìm kiếm dùng chung cho chợ và diễn đàn. */
export function SearchField({
  label,
  value,
  onChange,
  maxLength,
  className,
}: {
  /** Vừa là chữ gợi ý vừa là nhãn đọc */
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  className?: string;
}) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        maxLength={maxLength}
        autoComplete="off"
        className="my-0 h-10 bg-white pl-10 pr-3"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
