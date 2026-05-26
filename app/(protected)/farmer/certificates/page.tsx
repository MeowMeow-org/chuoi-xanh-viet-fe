"use client";

import { useMemo, useState } from "react";
import { Building2, FileText, Plus, ShieldCheck } from "lucide-react";

import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ListSkeleton } from "@/components/shared/Skeletons";
import { Badge } from "@/components/ui/badge";

import { useMyFarmsQuery } from "@/hooks/useFarm";
import { useMyFarmCertsQuery } from "@/hooks/useCertificate";
import {
  CERT_TYPE_LABEL,
  type FarmCertStatus,
  type FarmCertificate,
} from "@/services/certificate";
import { FarmCertUploadDialog } from "@/components/farmer/FarmCertUploadDialog";
import FarmerWorkflowTour from "@/components/onboarding/FarmerWorkflowTour";
import { FARMER_CERTIFICATES_ONBOARDING_KEY } from "@/lib/onboarding/farmerKeys";
import { cn } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

function statusColor(
  status: FarmCertStatus,
): "default" | "secondary" | "outline" {
  if (status === "approved") return "default";
  if (status === "pending") return "secondary";
  return "outline";
}

function statusLabel(status: FarmCertStatus): string {
  if (status === "pending") return "Chờ duyệt";
  if (status === "approved") return "Đã duyệt";
  if (status === "rejected") return "Bị từ chối";
  if (status === "expired") return "Hết hạn";
  return "Đã vô hiệu";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN");
}

/** Hiển thị tên + địa chỉ / liên hệ HTX được gán xét duyệt. */
function reviewerCooperativeSummary(cert: FarmCertificate): {
  title: string;
  lines: string[];
} | null {
  if (cert.approver_scope !== "cooperative") return null;
  const coop = cert.reviewer_cooperative;
  const name = coop?.full_name?.trim();
  if (!coop || !name) {
    return {
      title: "HTX xử lý hồ sơ",
      lines: [
        "Hệ thống đang gán hợp tác xã phù hợp. Thông tin liên hệ sẽ hiện sau khi có HTX.",
      ],
    };
  }
  const lines: string[] = [];
  const addr = coop.contact_address?.trim();
  if (addr) lines.push(addr);
  const bits = [
    coop.phone ? `Điện thoại: ${coop.phone}` : null,
    coop.email?.trim() ? `Email: ${coop.email.trim()}` : null,
  ].filter(Boolean) as string[];
  if (bits.length) lines.push(bits.join(" · "));
  if (!lines.length) {
    lines.push(
      "HTX chưa khai báo địa chỉ trên hệ thống — chỉ có thể liên hệ qua tài khoản HTX.",
    );
  }
  return { title: name, lines };
}

const LIST_PAGE_SIZE = 5;

export default function FarmerCertificatesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [listPage, setListPage] = useState(1);
  const { farms } = useMyFarmsQuery({ page: 1, limit: 100 });
  const myCertsQuery = useMyFarmCertsQuery({ page: 1, limit: 100 });

  const allItems = useMemo(
    () => myCertsQuery.data?.items ?? [],
    [myCertsQuery.data],
  );
  const archivedCount = useMemo(
    () =>
      allItems.filter((c) => c.status === "expired" || c.status === "revoked")
        .length,
    [allItems],
  );
  const filteredItems = useMemo(
    () =>
      showArchived
        ? allItems
        : allItems.filter(
            (c) => c.status !== "expired" && c.status !== "revoked",
          ),
    [allItems, showArchived],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / LIST_PAGE_SIZE),
  );

  const safePage = Math.min(listPage, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * LIST_PAGE_SIZE;
    return filteredItems.slice(start, start + LIST_PAGE_SIZE);
  }, [filteredItems, safePage]);

  const listMeta: PaginationMeta = useMemo(
    () => ({
      page: safePage,
      limit: LIST_PAGE_SIZE,
      total: filteredItems.length,
      totalPages,
      previousPage: safePage > 1 ? safePage - 1 : null,
      nextPage: safePage < totalPages ? safePage + 1 : null,
    }),
    [safePage, filteredItems.length, totalPages],
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
      <PageHeader
        id="onboarding-certs-intro"
        title="Chứng chỉ nông trại"
        description="Nộp và theo dõi trạng thái VietGAP (và các chứng chỉ khác). Hệ thống sẽ chuyển hồ sơ tới HTX phù hợp gần nông trại nhất để xét duyệt."
        actions={
          <Button size="lg" className="gap-1" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Nộp chứng chỉ
          </Button>
        }
      />
      <div>
        <FarmCertUploadDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          farms={farms.map((f) => ({ id: f.id, name: f.name }))}
        />
      </div>

      <div id="onboarding-certs-body" className="space-y-4">
      {archivedCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start text-xs text-muted-foreground hover:text-foreground"
          onClick={() => {
            setShowArchived((v) => !v);
            setListPage(1);
          }}
        >
          {showArchived
            ? `Ẩn chứng chỉ đã hết hạn / vô hiệu (${archivedCount})`
            : `Hiển thị chứng chỉ đã hết hạn / vô hiệu (${archivedCount})`}
        </Button>
      )}

      {myCertsQuery.isLoading ? (
        <ListSkeleton rows={3} label="Đang tải chứng chỉ" />
      ) : myCertsQuery.isError ? (
        <ErrorState
          message="Không tải được chứng chỉ của bạn."
          onRetry={() => void myCertsQuery.refetch()}
        />
      ) : filteredItems.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Bạn chưa nộp chứng chỉ nào. Nhấn &quot;Nộp chứng chỉ&quot; để bắt
            đầu.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {pagedItems.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      <span className="font-semibold">
                        {CERT_TYPE_LABEL[c.type]}
                      </span>
                      <Badge variant={statusColor(c.status)}>
                        {statusLabel(c.status)}
                      </Badge>
                      {c.approver_scope === "admin" ? (
                        <Badge
                          variant="outline"
                          className="text-xs"
                          title="Hồ sơ do quản trị viên xét duyệt"
                        >
                          Admin xét duyệt
                        </Badge>
                      ) : null}
                    </div>
                    {(() => {
                      const coopInfo = reviewerCooperativeSummary(c);
                      if (!coopInfo) return null;
                      return (
                        <div className="flex gap-2 rounded-lg border border-[hsl(142,25%,88%)] bg-[hsl(120,35%,98%)]/90 px-3 py-2 text-xs text-foreground">
                          <Building2 className="h-4 w-4 shrink-0 text-[hsl(142,58%,32%)] mt-0.5" />
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-medium text-muted-foreground">
                              HTX xử lý chứng chỉ
                            </p>
                            <p className="font-medium leading-snug">{coopInfo.title}</p>
                            {coopInfo.lines.map((line, i) => (
                              <p
                                key={i}
                                className="text-muted-foreground leading-snug"
                              >
                                {line}
                              </p>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                    <p className="text-xs text-muted-foreground">
                      Nông trại: <b>{c.farm?.name ?? "—"}</b>
                    </p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-2 text-xs text-muted-foreground">
                      <dt>Số giấy:</dt>
                      <dd className="text-foreground">
                        {c.certificate_no ?? "—"}
                      </dd>
                      <dt>Đơn vị cấp:</dt>
                      <dd className="text-foreground">{c.issuer ?? "—"}</dd>
                      <dt>Hiệu lực:</dt>
                      <dd className="text-foreground">
                        {formatDate(c.issued_at)} → {formatDate(c.expires_at)}
                      </dd>
                    </dl>
                    {c.reviewer_note?.trim() &&
                      (c.status === "approved" ||
                        c.status === "rejected" ||
                        c.status === "revoked") && (
                        <p
                          className={cn(
                            "rounded-md border px-2.5 py-1.5 text-xs",
                            c.status === "rejected" || c.status === "revoked"
                              ? "border-red-200/90 bg-red-50/80 text-red-800"
                              : "border-[hsl(142,20%,88%)] bg-[hsl(120,30%,98%)] text-foreground",
                          )}
                        >
                          <span className="font-medium text-muted-foreground">
                            {c.status === "approved" &&
                              "Ghi chú từ người duyệt: "}
                            {c.status === "rejected" && "Lý do từ chối: "}
                            {c.status === "revoked" && "Ghi chú thu hồi: "}
                          </span>
                          {c.reviewer_note}
                        </p>
                      )}
                  </div>
                  {c.file_url && (
                    <a
                      href={c.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <FileText className="h-3 w-3" />
                      Xem file
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {listMeta.totalPages > 1 ? (
            <Pagination
              meta={listMeta}
              onPageChange={(p) =>
                setListPage(Math.min(Math.max(1, p), totalPages))
              }
              className="pt-2"
            />
          ) : null}
        </div>
      )}
      </div>

      <FarmerWorkflowTour
        storageKey={FARMER_CERTIFICATES_ONBOARDING_KEY}
        steps={[
          {
            targetId: "onboarding-certs-intro",
            title: "Trang chứng chỉ",
            description:
              "Theo dõi VietGAP và loại khác. Bấm Nộp chứng chỉ để chọn nông trại, điền thông tin và đính kèm file. HTX gần nhất thường là bên xét duyệt.",
          },
          {
            targetId: "onboarding-certs-body",
            title: "Danh sách & trạng thái",
            description:
              "Mỗi dòng cho biết chờ duyệt, đã duyệt hoặc từ chối. Có thể bật xem chứng chỉ hết hạn khi cần. File PDF xem tại liên kết Xem file.",
          },
        ]}
      />
    </div>
  );
}
