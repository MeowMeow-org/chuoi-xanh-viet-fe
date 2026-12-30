"use client";

import { Suspense } from "react";
import Link from "next/link";

import { ChatView } from "@/components/chat/ChatView";
import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ConsumerMessagesPage() {
  return (
    <Suspense>
      <ConsumerLayout>
        <ChatView
          basePath="/consumer/messages"
          param="c"
          storageKey="consumer_last_conversation"
          emptyHint="Muốn hỏi về sản phẩm, bấm “Nhắn nông hộ” ở trang sản phẩm hoặc gian hàng."
          emptyAction={
            <Link
              href="/marketplace"
              className={cn(buttonVariants({ size: "lg" }), "text-white!")}
            >
              Xem chợ nông sản
            </Link>
          }
        />
      </ConsumerLayout>
    </Suspense>
  );
}
