"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Bot, Loader2, Send, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { cn } from "@/lib/utils";
import {
  chatbotService,
  type ConversationTurn,
  type GuestChatStatus,
} from "@/services/chatbot";

const MAX_LENGTH = 300;

const SUGGESTIONS = [
  "Làm sao tra nguồn gốc sản phẩm?",
  "VietGAP là gì?",
  "Bảo quản rau lá được lâu bằng cách nào?",
];

const STATUS_KEY = ["guest-chat-status"];

type GuestChatPanelProps = {
  /** viaKeyboard: đóng bằng bàn phím thì nút mở chat mới cần hiện viền focus */
  onClose: (viaKeyboard?: boolean) => void;
  loginHref: string;
  registerHref: string;
};

/** Khung hỏi thử trợ lý AI cho khách. Số câu còn lại do server đếm. */
export function GuestChatPanel({ onClose, loginHref, registerHref }: GuestChatPanelProps) {
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: STATUS_KEY,
    queryFn: chatbotService.guestStatus,
    retry: 1,
  });

  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const messages: ConversationTurn[] = status.data?.messages ?? [];
  const limit = status.data?.limit;
  const remaining = status.data?.remaining;
  const isOut = remaining === 0;
  const isOff = status.isError || status.data?.enabled === false;

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending, isOut]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || pending || isOut || isOff) return;
    setError(null);
    setPending(question);
    setInput("");
    try {
      const res = await chatbotService.askAsGuest(question);
      queryClient.setQueryData<GuestChatStatus>(STATUS_KEY, (old) => ({
        enabled: true,
        limit: res.limit,
        remaining: res.remaining,
        messages: [
          ...(old?.messages ?? []),
          { role: "user", content: question },
          { role: "assistant", content: res.reply },
        ],
      }));
    } catch (err) {
      setInput(question);
      setError(
        (isAxiosError(err) && err.response?.data?.message) ||
          "Không gửi được câu hỏi, bạn kiểm tra mạng rồi thử lại nhé.",
      );
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    } finally {
      setPending(null);
    }
  };

  return createPortal(
    <section
      role="dialog"
      aria-labelledby="guest-chat-title"
      className="fixed inset-x-0 bottom-0 top-14 z-60 flex flex-col border bg-card text-card-foreground shadow-lg md:inset-x-auto md:bottom-6 md:right-6 md:top-auto md:h-[min(36rem,calc(100dvh-6.5rem))] md:w-96 md:overflow-hidden md:rounded-2xl"
    >
      <header className="flex items-center gap-3 border-b py-3 pl-4 pr-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Bot className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="guest-chat-title" className="text-base font-semibold leading-tight">
            Hỏi trợ lý AI
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {remaining !== undefined && !isOff
              ? `Còn ${remaining}/${limit} câu hỏi thử hôm nay`
              : "Hỏi về nông sản và cách dùng web"}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 rounded-full text-muted-foreground"
          onClick={(e) => onClose(e.detail === 0)}
          aria-label="Đóng khung hỏi AI"
        >
          <X className="size-5" />
        </Button>
      </header>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {isOff ? (
          <p className="text-sm text-muted-foreground">
            Trợ lý AI đang tạm nghỉ, bạn quay lại sau nhé.
          </p>
        ) : messages.length === 0 && !pending ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Hỏi về cách chọn, bảo quản nông sản, tiêu chuẩn canh tác hoặc cách
              dùng Chuỗi Xanh Việt.
            </p>
            <div className="flex flex-col items-start gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={!status.data}
                  onClick={() => void ask(s)}
                  className="min-h-10 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:opacity-60"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.content} />
        ))}
        {pending && (
          <>
            <Bubble role="user" text={pending} />
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Đang trả lời…
            </p>
          </>
        )}
      </div>

      <div className="border-t px-4 py-3">
        {isOut ? (
          <div className="space-y-3">
            <p className="text-sm">
              Bạn đã hỏi hết {limit} câu thử hôm nay. Đăng ký tài khoản miễn phí
              để mua hàng và theo dõi đơn, hoặc quay lại hỏi tiếp vào ngày mai.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={loginHref}
                onClick={() => onClose()}
                className="inline-flex h-10 items-center justify-center rounded-lg border text-sm font-semibold hover:bg-accent"
              >
                Đăng nhập
              </Link>
              <Link
                href={registerHref}
                onClick={() => onClose()}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white! transition hover:bg-primary/90"
              >
                Đăng ký
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="space-y-2"
          >
            <div className="flex items-end gap-1 rounded-xl border bg-background p-1 transition-colors focus-within:border-primary">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={MAX_LENGTH}
                disabled={isOff}
                aria-label="Câu hỏi của bạn"
                aria-describedby={error ? "guest-chat-error" : undefined}
                placeholder="Nhập câu hỏi…"
                onChange={(e) => {
                  setInput(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  // isComposing: đang gõ dấu bằng bộ gõ tiếng Việt thì Enter chưa phải là gửi
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void ask(input);
                  }
                }}
                className="field-sizing-content max-h-28 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-6 outline-none md:text-sm md:leading-6"
              />
              <Button
                type="submit"
                size="icon"
                className="h-10 w-10 shrink-0"
                disabled={!input.trim() || Boolean(pending) || isOff}
                aria-label="Gửi câu hỏi"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <FieldError id="guest-chat-error" message={error} />
          </form>
        )}
      </div>
    </section>,
    document.body,
  );
}

function Bubble({ role, text }: { role: "user" | "assistant"; text: string }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[88%] whitespace-pre-line wrap-break-word rounded-lg px-3 py-2 text-sm leading-relaxed",
        role === "user" ? "ml-auto bg-primary/15" : "bg-muted",
      )}
    >
      {/* Model đôi khi vẫn trả **đậm** dù đã dặn dùng chữ thuần */}
      {text.replace(/\*\*/g, "")}
    </div>
  );
}
