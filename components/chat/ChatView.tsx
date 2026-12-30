"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, MessagesSquare, Send } from "lucide-react";

import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatConversationsQuery } from "@/hooks/useChatUnread";
import { connectChatSocketWithToken } from "@/lib/chatSocket";
import { roleLabel } from "@/lib/roleLabel";
import { cn } from "@/lib/utils";
import type { ChatConversation, ChatMessage } from "@/services/chat";
import { chatService } from "@/services/chat/chatService";
import { useAuthStore } from "@/store/useAuthStore";

const getPeer = (conv: ChatConversation, meId: string | null | undefined) => {
  if (!meId) return conv.participant1;
  return conv.participant1.id === meId ? conv.participant2 : conv.participant1;
};

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const formatClock = (iso: string) =>
  new Date(iso).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** Trong danh sách: hôm nay hiện giờ, còn lại hiện ngày. */
function formatListTime(iso: string) {
  const d = new Date(iso);
  return isSameDay(d, new Date())
    ? formatClock(iso)
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

function formatDayLabel(iso: string) {
  const d = new Date(iso);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(d, new Date())) return "Hôm nay";
  if (isSameDay(d, yesterday)) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Hai tin liền nhau của cùng người trong 5 phút thì gộp thành một cụm. */
function isGrouped(a: ChatMessage | undefined, b: ChatMessage | undefined) {
  if (!a || !b || a.senderUserId !== b.senderUserId) return false;
  const ta = new Date(a.createdAt);
  const tb = new Date(b.createdAt);
  return isSameDay(ta, tb) && Math.abs(tb.getTime() - ta.getTime()) < 300_000;
}

/** Trang Tin nhắn dùng chung cho người mua và nông hộ. */
export function ChatView({
  basePath,
  param,
  storageKey,
  emptyHint,
  emptyAction,
}: {
  basePath: string;
  /** Tên tham số URL giữ cuộc trò chuyện đang mở */
  param: string;
  storageKey: string;
  emptyHint: string;
  emptyAction?: React.ReactNode;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? null;

  const selectedId = searchParams.get(param);
  const [composerValue, setComposerValue] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  const conversationsQuery = useChatConversationsQuery();

  const messagesQuery = useQuery({
    queryKey: ["chat-messages", selectedId],
    queryFn: () =>
      chatService.listMessages(selectedId as string, { limit: 100 }),
    enabled: !!selectedId,
    refetchInterval: selectedId ? 6_000 : false,
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      chatService.sendMessage(selectedId as string, content),
    onSuccess: (msg) => {
      setComposerValue("");
      queryClient.setQueryData<
        Awaited<ReturnType<typeof chatService.listMessages>>
      >(["chat-messages", selectedId], (old) => {
        if (!old) return old;
        if (old.items.some((m) => m.id === msg.id)) return old;
        return {
          ...old,
          items: [...old.items, msg],
          meta: { ...old.meta, total: old.meta.total + 1 },
        };
      });
      queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
    },
  });

  const conversations = useMemo(
    () => conversationsQuery.data ?? [],
    [conversationsQuery.data],
  );
  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId],
  );
  const messages: ChatMessage[] = messagesQuery.data?.items ?? [];

  // Máy tính có hai cột nên mở sẵn cuộc gần nhất. Điện thoại một cột: để người dùng tự chọn,
  // nếu tự mở thì bấm quay lại sẽ bị đẩy vào lại.
  useEffect(() => {
    if (selectedId || conversations.length === 0) return;
    if (!window.matchMedia("(min-width: 768px)").matches) return;
    const last = localStorage.getItem(storageKey);
    const target =
      conversations.find((c) => c.id === last)?.id ?? conversations[0]?.id;
    if (target) router.replace(`${basePath}?${param}=${target}`);
  }, [selectedId, conversations, router, basePath, param, storageKey]);

  useEffect(() => {
    // Cuộn riêng khung tin, không kéo cả trang theo
    const box = threadRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [selectedId, messages.length]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    void (async () => {
      try {
        await chatService.markConversationRead(selectedId);
        if (cancelled) return;
        queryClient.setQueryData<ChatConversation[]>(
          ["chat-conversations"],
          (old) =>
            old?.map((c) =>
              c.id === selectedId ? { ...c, unreadCount: 0 } : c,
            ) ?? old,
        );
      } catch {
        if (!cancelled) {
          void queryClient.invalidateQueries({
            queryKey: ["chat-conversations"],
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, messages.length, queryClient]);

  useEffect(() => {
    if (!selectedId) return;
    const socket = connectChatSocketWithToken();
    const onMessage = (msg: ChatMessage) => {
      if (msg.conversationId === selectedId) {
        queryClient.setQueryData<
          Awaited<ReturnType<typeof chatService.listMessages>>
        >(["chat-messages", selectedId], (old) => {
          if (!old) {
            return {
              items: [msg],
              meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
            };
          }
          if (old.items.some((m) => m.id === msg.id)) return old;
          const total = old.meta.total + 1;
          return {
            ...old,
            items: [...old.items, msg],
            meta: {
              ...old.meta,
              total,
              totalPages: Math.max(1, Math.ceil(total / old.meta.limit)),
            },
          };
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
    };

    socket.emit("chat:join", { conversationId: selectedId });
    socket.on("chat:message", onMessage);
    return () => {
      socket.emit("chat:leave", { conversationId: selectedId });
      socket.off("chat:message", onMessage);
    };
  }, [selectedId, queryClient]);

  const handleSelect = (id: string) => {
    localStorage.setItem(storageKey, id);
    router.replace(`${basePath}?${param}=${id}`);
  };

  const handleBack = () => {
    router.replace(basePath);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerValue.trim();
    if (!trimmed || !selectedId || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  };

  const peer = selectedConversation
    ? getPeer(selectedConversation, userId)
    : null;

  return (
    <div className="container py-6 pb-24 md:pb-10">
      <PageHeader title="Tin nhắn" className="mb-4" />

      {conversationsQuery.isError ? (
        <ErrorState
          message="Không tải được tin nhắn."
          onRetry={() => void conversationsQuery.refetch()}
        />
      ) : conversationsQuery.isSuccess && conversations.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border bg-card px-6 py-16 text-center shadow-sm md:py-24">
          <MessagesSquare
            className="size-10 text-primary"
            strokeWidth={1.5}
            aria-hidden
          />
          <h2 className="mt-4 text-base font-semibold">
            Chưa có cuộc trò chuyện nào
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {emptyHint}
          </p>
          {emptyAction && <div className="mt-5">{emptyAction}</div>}
        </div>
      ) : (
        <div className="grid h-[calc(100dvh-13rem)] min-h-96 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card shadow-sm md:h-[calc(100dvh-11rem)] md:grid-cols-[18rem_minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside
            aria-label="Danh sách cuộc trò chuyện"
            className={cn(
              "min-h-0 overflow-y-auto overscroll-contain p-2 md:border-r",
              selectedId && "hidden md:block",
            )}
          >
            {conversationsQuery.isLoading ? (
              <div role="status" aria-label="Đang tải cuộc trò chuyện">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-3">
                    <Skeleton className="size-11 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {conversations.map((conv) => {
                  const p = getPeer(conv, userId);
                  const unread = conv.unreadCount ?? 0;
                  const active = conv.id === selectedId;
                  const preview = conv.lastMessagePreview?.trim();
                  return (
                    <li key={conv.id}>
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        onClick={() => handleSelect(conv.id)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors",
                          active ? "bg-primary/10" : "hover:bg-muted",
                        )}
                      >
                        <UserAvatar name={p.fullName} className="size-11 text-base" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span
                              className={cn(
                                "truncate text-sm",
                                unread > 0 ? "font-bold" : "font-semibold",
                              )}
                            >
                              {p.fullName ?? "Người dùng"}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {formatListTime(conv.lastMessageAt ?? conv.updatedAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "truncate text-sm",
                                unread > 0
                                  ? "font-medium text-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {preview
                                ? `${conv.lastMessageSenderUserId === userId ? "Bạn: " : ""}${preview}`
                                : roleLabel(p.role)}
                            </span>
                            {unread > 0 && (
                              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-semibold tabular-nums text-white">
                                {unread > 99 ? "99+" : unread}
                                <span className="sr-only"> tin chưa đọc</span>
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <section
            aria-label={peer ? `Trò chuyện với ${peer.fullName}` : "Trò chuyện"}
            className={cn(
              "min-h-0 min-w-0 flex-col",
              selectedId ? "flex" : "hidden md:flex",
            )}
          >
            {peer ? (
              <>
                <header className="flex shrink-0 items-center gap-3 border-b px-3 py-2.5 md:px-5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Về danh sách tin nhắn"
                    className="-mr-1 md:hidden"
                    onClick={handleBack}
                  >
                    <ArrowLeft className="size-5" />
                  </Button>
                  <UserAvatar name={peer.fullName} />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">
                      {peer.fullName ?? "Người dùng"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {roleLabel(peer.role)}
                    </p>
                  </div>
                </header>

                <div
                  ref={threadRef}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background px-3 py-4 md:px-5"
                >
                  {messagesQuery.isLoading ? (
                    <div className="space-y-3" role="status" aria-label="Đang tải tin nhắn">
                      {["w-2/5", "ml-auto w-1/3", "w-1/2", "ml-auto w-2/5"].map(
                        (w, i) => (
                          <Skeleton key={i} className={cn("h-10 rounded-2xl", w)} />
                        ),
                      )}
                    </div>
                  ) : messagesQuery.isError ? (
                    <ErrorState
                      message="Không tải được cuộc trò chuyện."
                      onRetry={() => void messagesQuery.refetch()}
                    />
                  ) : messages.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      Chưa có tin nhắn. Bạn nhắn trước nhé.
                    </p>
                  ) : (
                    messages.map((msg, i) => {
                      const mine = msg.senderUserId === userId;
                      const prev = messages[i - 1];
                      const joinsPrev = isGrouped(prev, msg);
                      const joinsNext = isGrouped(msg, messages[i + 1]);
                      const newDay =
                        !prev ||
                        !isSameDay(new Date(prev.createdAt), new Date(msg.createdAt));
                      return (
                        <div key={msg.id}>
                          {newDay && (
                            <p className="py-3 text-center text-xs font-medium text-muted-foreground">
                              {formatDayLabel(msg.createdAt)}
                            </p>
                          )}
                          <div
                            className={cn(
                              "flex flex-col",
                              mine ? "items-end" : "items-start",
                              newDay ? "" : joinsPrev ? "mt-1" : "mt-3",
                            )}
                          >
                            <p
                              className={cn(
                                "max-w-[85%] whitespace-pre-wrap wrap-anywhere rounded-2xl px-3.5 py-2 text-sm leading-relaxed md:max-w-[70%]",
                                mine
                                  ? "bg-[hsl(142,71%,28%)] text-white"
                                  : "border bg-card text-foreground",
                                !joinsNext && (mine ? "rounded-br-md" : "rounded-bl-md"),
                              )}
                            >
                              {msg.content}
                            </p>
                            {!joinsNext && (
                              <time
                                dateTime={msg.createdAt}
                                className="mt-1 px-1 text-xs text-muted-foreground"
                              >
                                {formatClock(msg.createdAt)}
                              </time>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex shrink-0 items-center gap-2 border-t p-3 md:px-5"
                >
                  <Input
                    value={composerValue}
                    onChange={(e) => setComposerValue(e.target.value)}
                    placeholder="Nhập tin nhắn"
                    aria-label="Nhập tin nhắn"
                    autoComplete="off"
                    readOnly={sendMutation.isPending}
                    className="my-0 h-11"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    aria-label="Gửi"
                    className="size-11 shrink-0"
                    disabled={!composerValue.trim() || sendMutation.isPending}
                  >
                    {sendMutation.isPending ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : (
                      <Send className="size-5" />
                    )}
                  </Button>
                </form>
              </>
            ) : conversationsQuery.isLoading ? null : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
                {selectedId
                  ? "Không tìm thấy cuộc trò chuyện này."
                  : "Chọn một cuộc trò chuyện để xem."}
                {selectedId && (
                  <Button type="button" variant="outline" onClick={handleBack}>
                    Về danh sách
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
