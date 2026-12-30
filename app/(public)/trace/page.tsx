"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/useAuthStore";

export default function PublicTraceLookupPage() {
  const router = useRouter();
  const isGuest = useAuthStore((s) => !s.accessToken);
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
      <div className="container space-y-4 py-6 pb-20 md:pb-8">
        <PageHeader
          title="Tra cứu nguồn gốc"
          description="Nhập mã in trên bao bì để xem hành trình canh tác, không cần đăng nhập"
        />

        <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Card>
            <CardContent className="p-5">
              <form onSubmit={handleSubmit} noValidate>
                <Label htmlFor="trace-code">Mã truy xuất</Label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="trace-code"
                      placeholder="Ví dụ: CXV-XXXXXX"
                      autoComplete="off"
                      autoCapitalize="characters"
                      className="my-0 h-11 rounded-lg pl-10"
                      value={code}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? "trace-code-error" : undefined}
                      onChange={(e) => {
                        setCode(e.target.value);
                        setError("");
                      }}
                    />
                  </div>
                  <Button type="submit" className="h-11 shrink-0 px-5">
                    Tra cứu
                  </Button>
                </div>
                <FieldError
                  id="trace-code-error"
                  message={error}
                  className="mt-1.5"
                />
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5 text-sm">
              <h2 className="font-semibold">Mẹo tra cứu</h2>
              <ul className="list-disc space-y-1.5 pl-4 text-muted-foreground">
                <li>
                  Mỗi lô bán có mã ngắn dạng <code>CXV-…</code> kèm mã QR trên
                  nhãn.
                </li>
                <li>
                  Mở camera điện thoại quét mã QR để vào thẳng trang kết quả.
                </li>
                <li>Có thể nhập mã ngắn hoặc mã đầy đủ của lô.</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {isGuest && (
          <p className="text-sm text-muted-foreground">
            Muốn mua hàng và theo dõi đơn?{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        )}
      </div>
    </ConsumerLayout>
  );
}
