"use client";

import { use } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Loader2 } from "lucide-react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import TraceSeasonView from "@/components/trace/TraceSeasonView";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTraceResolveQuery } from "@/hooks/useTrace";
import { PageHeader } from "@/components/shared/PageHeader";
import { traceErrorMessage } from "@/components/trace/traceErrorMessage";

export default function PublicTraceResultPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const decodedCode = decodeURIComponent(code);
  const { data: resolved, isLoading, isError, error } = useTraceResolveQuery(
    decodedCode,
    { publicAccess: true },
  );

  return (
    <ConsumerLayout>
      <div className="container mx-auto max-w-2xl space-y-4 py-6 pb-20 md:pb-10">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/truy-xuat"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-1.5 -ml-2",
            )}
          >
            <ArrowLeft className="h-4 w-4" />
            Nhập mã khác
          </Link>
        </div>

        <PageHeader
          title="Truy xuất sản phẩm"
          description={
            <>
              Mã: <span className="font-mono">{decodedCode}</span>
            </>
          }
        />

        {isLoading && (
          <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tìm sản phẩm...
          </div>
        )}

        {!isLoading && isError && (
          <Card>
            <CardContent className="space-y-4 p-6 text-center">
              <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
              <div className="space-y-1">
                <p className="font-medium">Không tìm thấy mã truy xuất</p>
                <p className="text-sm text-muted-foreground">
                  {traceErrorMessage(error)}
                </p>
              </div>
              <Link
                href="/truy-xuat"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "inline-flex px-4")}
              >
                Nhập mã khác
              </Link>
            </CardContent>
          </Card>
        )}

        {!isLoading && resolved && (
          <TraceSeasonView seasonId={resolved.seasonId} publicAccess />
        )}
      </div>
    </ConsumerLayout>
  );
}
