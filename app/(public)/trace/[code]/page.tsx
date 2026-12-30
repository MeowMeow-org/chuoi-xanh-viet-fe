"use client";

import { use } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2 } from "lucide-react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import TraceSeasonView from "@/components/trace/TraceSeasonView";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useTraceResolveQuery } from "@/hooks/useTrace";
import { BackLink } from "@/components/shared/BackLink";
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
      <div className="container space-y-4 py-6 pb-20 md:pb-8">
        <BackLink href="/trace">Nhập mã khác</BackLink>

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
                href="/trace"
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
