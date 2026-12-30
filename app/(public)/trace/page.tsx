"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Leaf, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const SAMPLE_CODE = "CXV-7K2M9Q";

/** Đúng những phần trang kết quả có hiển thị, không hứa thêm. */
const RESULTS = [
  {
    title: "Nơi trồng",
    detail: "Tên nông trại, địa chỉ và diện tích canh tác.",
  },
  {
    title: "Nhật ký canh tác",
    detail: "Từng lần gieo, bón, tưới, phun kèm ngày thực hiện.",
  },
  {
    title: "Mùa vụ và lô bán",
    detail: "Ngày bắt đầu, ngày thu hoạch, sản lượng và các lô đã phát hành.",
  },
  {
    title: "Dấu xác thực blockchain",
    detail: "Dùng để kiểm tra nhật ký có bị sửa sau khi chốt hay không.",
  },
];

export default function PublicTraceLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = code.trim();
    if (!value) {
      setError("Vui lòng nhập mã truy xuất");
      return;
    }
    router.push(`/trace/${encodeURIComponent(value)}`);
  };

  return (
    <ConsumerLayout>
      <div className="container space-y-6 py-6 pb-20 md:pb-10">
        <PageHeader
          title="Tra cứu nguồn gốc"
          description="Xem nông sản bạn cầm trên tay được trồng ở đâu, chăm sóc thế nào"
        />

        <section className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col justify-center px-4 py-6 sm:px-8 md:py-10 lg:px-12">
            <form onSubmit={handleSubmit} noValidate className="w-full max-w-xl">
              <Label htmlFor="trace-code" className="text-base font-semibold">
                Nhập mã trên tem
              </Label>
              <div
                className={cn(
                  "mt-3 flex items-center gap-2 rounded-xl border bg-background p-1.5 transition-colors focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15",
                  error && "border-destructive",
                )}
              >
                <QrCode
                  className="ml-2 size-5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <input
                  id="trace-code"
                  type="text"
                  placeholder={`Ví dụ: ${SAMPLE_CODE}`}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base font-semibold uppercase outline-none placeholder:font-normal placeholder:normal-case placeholder:text-muted-foreground"
                  value={code}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={
                    error ? "trace-code-error trace-code-hint" : "trace-code-hint"
                  }
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError("");
                  }}
                />
                <Button type="submit" className="h-11 px-4 sm:px-6">
                  Tra cứu
                </Button>
              </div>
              <FieldError
                id="trace-code-error"
                message={error}
                className="mt-2"
              />
              <p
                id="trace-code-hint"
                className="mt-3 text-sm leading-relaxed text-muted-foreground"
              >
                Hoặc mở camera điện thoại, quét mã QR trên tem để vào thẳng kết
                quả. Không cần đăng nhập.
              </p>
            </form>
          </div>

          <SampleLabel />
        </section>

        <section aria-labelledby="trace-results" className="pt-2">
          <h2 id="trace-results" className="text-base font-semibold">
            Mỗi mã cho bạn biết
          </h2>
          <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            {RESULTS.map((r) => (
              <div key={r.title}>
                <dt className="text-sm font-semibold">{r.title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {r.detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </ConsumerLayout>
  );
}

/** Tem mẫu: chỉ cho khách biết mã nằm ở đâu trên bao bì. */
function SampleLabel() {
  return (
    <figure className="flex flex-col items-center justify-center gap-3 border-t bg-primary/8 px-4 py-6 md:border-l md:border-t-0 md:py-8">
      <div className="w-52 overflow-hidden rounded-xl border bg-white text-center shadow-sm">
        <p className="flex items-center justify-center gap-1.5 bg-primary py-2 text-sm font-semibold text-white">
          <Leaf className="size-4" aria-hidden />
          Chuỗi Xanh Việt
        </p>
        <div className="px-4 pb-4 pt-4">
          <QRCodeSVG
            value={"https://chuoixanhviet.site/trace"}
            size={112}
            fgColor="hsl(150, 10%, 15%)"
            className="mx-auto"
            aria-hidden
          />
          <p className="mt-3 border-t border-dashed pt-3 text-xs text-muted-foreground">
            Mã truy xuất
          </p>
          <p className="text-lg font-bold tabular-nums text-foreground">
            {SAMPLE_CODE}
          </p>
        </div>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        Tem mẫu, không phải mã thật
      </figcaption>
    </figure>
  );
}
