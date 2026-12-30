"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
      <div className="container space-y-8 py-6 pb-20 md:pb-10">
        <section className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12 lg:gap-20">
          <div className="space-y-6">
            <PageHeader
              title="Tra cứu nguồn gốc"
              description="Xem nông sản bạn cầm trên tay được trồng ở đâu, chăm sóc thế nào"
            />
            <form onSubmit={handleSubmit} noValidate>
              <Label htmlFor="trace-code">Mã trên tem</Label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <Input
                  id="trace-code"
                  placeholder={SAMPLE_CODE}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="my-0 h-13 min-w-0 rounded-lg sm:flex-1 bg-white px-4 text-lg font-medium uppercase tracking-wide placeholder:font-normal placeholder:text-muted-foreground md:text-lg"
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
                <Button type="submit" className="h-13 px-7 text-base font-semibold">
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
                className="mt-3 text-sm text-muted-foreground"
              >
                Hoặc mở camera điện thoại, quét mã QR trên tem để vào thẳng kết
                quả. Không cần đăng nhập.
              </p>
            </form>
          </div>

          <SampleLabel />
        </section>

        <section aria-labelledby="trace-results" className="border-t pt-6">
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
    <figure className="mx-auto w-full max-w-72 md:mx-0 md:w-72">
      <div className="-rotate-2 rounded-xl border bg-white p-5 shadow-md">
        <div className="mx-auto mb-4 h-3 w-3 rounded-full border bg-background" />
        <div className="flex items-end gap-4">
          <QRCodeSVG
            value={"https://chuoixanhviet.site/trace"}
            size={96}
            fgColor="hsl(150, 10%, 15%)"
            aria-hidden
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Quét bằng
            <br />
            camera
          </p>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Hoặc nhập mã này</p>
        <p className="mt-1 w-fit rounded-md bg-[hsl(48,95%,82%)] px-2 py-1 text-xl font-bold tracking-wide text-[hsl(150,10%,15%)]">
          {SAMPLE_CODE}
        </p>
      </div>
      <figcaption className="mt-4 text-center text-xs text-muted-foreground">
        Tem mẫu, không phải mã thật
      </figcaption>
    </figure>
  );
}
