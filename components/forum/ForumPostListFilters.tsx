"use client";

import type { ReactNode } from "react";
import { useId } from "react";
import { LayoutList, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  FORUM_LABEL_OPTIONS,
  type ForumLabelSlug,
} from "@/constants/forum-labels";
import { cn } from "@/lib/utils";

export type ForumPostViewMode = "current" | "list";

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-8 rounded-lg border px-3 text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary bg-primary/10 font-semibold text-[hsl(142,71%,28%)]"
          : "border-border bg-white font-medium hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

export function ForumPostListFilters({
  labelFilter,
  onLabelChange,
  searchDraft,
  onSearchDraftChange,
  viewMode,
  onViewModeChange,
  searchClassName,
  chipsClassName,
  className,
}: {
  labelFilter: ForumLabelSlug | undefined;
  onLabelChange: (slug: ForumLabelSlug | undefined) => void;
  searchDraft: string;
  onSearchDraftChange: (value: string) => void;
  viewMode?: ForumPostViewMode;
  onViewModeChange?: (mode: ForumPostViewMode) => void;
  searchClassName?: string;
  chipsClassName?: string;
  className?: string;
}) {
  const searchId = useId();
  return (
    <div className={cn("space-y-3", className)}>
      <div className={cn("space-y-1.5", searchClassName)}>
        <label
          htmlFor={searchId}
          className="text-sm font-semibold text-foreground"
        >
          Tìm bài viết
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id={searchId}
            type="search"
            placeholder="Nhập từ khóa"
            value={searchDraft}
            onChange={(e) => onSearchDraftChange(e.target.value)}
            maxLength={200}
            className="my-0 mt-1.5 h-11 w-full rounded-lg bg-white pl-9 pr-3"
            autoComplete="off"
          />
        </div>
      </div>
      <div
        className={cn(
          "flex flex-wrap gap-2",
          chipsClassName,
        )}
        role="group"
        aria-label="Lọc theo chủ đề"
      >
        <FilterChip
          active={labelFilter == null}
          onClick={() => onLabelChange(undefined)}
        >
          Tất cả
        </FilterChip>
        {FORUM_LABEL_OPTIONS.map(({ value, label }) => (
          <FilterChip
            key={value}
            active={labelFilter === value}
            onClick={() =>
              onLabelChange(labelFilter === value ? undefined : value)
            }
          >
            {label}
          </FilterChip>
        ))}
      </div>

      {viewMode && onViewModeChange && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-foreground">Kiểu hiển thị</p>
          <div className="inline-flex items-center rounded-md border border-border bg-muted/30 p-1">
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              aria-label="Dạng danh sách gọn"
              aria-pressed={viewMode === "list"}
              className={cn(
                "flex h-8 w-9 items-center justify-center rounded-sm transition-colors",
                viewMode === "list"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-background/70",
              )}
            >
              <LayoutList className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("current")}
              aria-label="Dạng đầy đủ"
              aria-pressed={viewMode === "current"}
              className={cn(
                "flex h-8 w-9 items-center justify-center rounded-sm transition-colors",
                viewMode === "current"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-background/70",
              )}
            >
              <div className="grid grid-cols-2 gap-0.5">
                <span className="h-1.5 w-1.5 rounded-xs bg-current" />
                <span className="h-1.5 w-1.5 rounded-xs bg-current" />
                <span className="h-1.5 w-1.5 rounded-xs bg-current" />
                <span className="h-1.5 w-1.5 rounded-xs bg-current" />
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
