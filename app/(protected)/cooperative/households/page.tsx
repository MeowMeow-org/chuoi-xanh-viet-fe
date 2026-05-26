"use client";

import { useEffect, useState } from "react";
import { Search, Users } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ListSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/shared/Pagination";
import { useCooperativeMembershipsQuery } from "@/hooks/useCooperativeMemberships";

const PAGE_SIZE = 8;

export default function CooperativeHouseholdsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      const next = search.trim();
      setDebouncedSearch((prev) => {
        if (prev !== next) queueMicrotask(() => setPage(1));
        return next;
      });
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const { items, pagination, isLoading, error, refetch } = useCooperativeMembershipsQuery(
    {
      status: "approved",
      page,
      limit: PAGE_SIZE,
      searchTerm: debouncedSearch || undefined,
    },
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
      <PageHeader
        title="Nông hộ trong HTX"
        description="Danh sách hộ đã được duyệt và gắn với hợp tác xã."
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Tìm theo tên chủ hộ, email, SĐT, tên trại, địa chỉ…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Tìm nông hộ"
        />
      </div>

      {!isLoading && !error && pagination != null && pagination.total > 0 && (
        <p className="text-xs text-muted-foreground">
          {pagination.total} nông hộ
          {debouncedSearch ? ` · lọc «${debouncedSearch}»` : ""}
        </p>
      )}

      {isLoading && (
        <ListSkeleton rows={4} avatar label="Đang tải danh sách nông hộ" />
      )}

      {!isLoading && error && (
        <ErrorState
          message="Không tải được danh sách nông hộ."
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !error && items.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
            <Users className="h-10 w-10 text-[hsl(142,71%,45%)]/50" />
            <p>
              {debouncedSearch
                ? `Không có nông hộ khớp «${debouncedSearch}».`
                : "Chưa có nông hộ nào được duyệt."}
            </p>
          </CardContent>
        </Card>
      )}

      {!isLoading && !error && items.length > 0 && (
        <>
          <div className="grid gap-3">
            {items.map((row) => (
              <Card key={row.id}>
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(142,71%,45%)]/10">
                          <Users className="h-4 w-4 text-[hsl(142,71%,45%)]" />
                        </span>
                        <h2 className="font-semibold text-[hsl(150,10%,18%)]">
                          {row.farmer.fullName}
                        </h2>
                        <Badge className="bg-[hsl(142,71%,45%)]/12 text-[hsl(142,58%,28%)] hover:bg-[hsl(142,71%,45%)]/15">
                          {row.farm.name}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {row.farmer.email} · {row.farmer.phone}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[row.farm.ward, row.farm.district, row.farm.province]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {pagination && (
            <Pagination
              meta={pagination}
              onPageChange={(next) => {
                if (next < 1 || next > pagination.totalPages) return;
                setPage(next);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
