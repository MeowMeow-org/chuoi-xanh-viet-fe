"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, MoreHorizontal, Send, Trash2, UserRound } from "lucide-react";
import { Image } from "antd";
import { showAppToast } from "@/components/ui/toast";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { forumSlugToLabel } from "@/constants/forum-labels";
import {
  FORUM_COMMENT_PAGE_SIZE,
  mergeForumCommentPages,
  useCreateForumCommentMutation,
  useDeleteForumCommentMutation,
  useDeleteForumPostMutation,
  useForumCommentsInfiniteQuery,
  useUpdateForumCommentMutation,
  useUpdateForumPostMutation,
} from "@/hooks/useForum";
import type { ForumPost } from "@/services/forum";
import { uploadService } from "@/services/upload/uploadService";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ForumPostImagePicker } from "@/components/forum/ForumPostImagePicker";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/utils";
import { formatRelativeTimeVN, formatDateTimeVN } from "@/lib/formatDateTimeVN";

/** Hình lá (nền xanh nhạt) thay cho icon ảnh vỡ của trình duyệt khi ảnh không tải được. */
const IMAGE_FALLBACK = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" fill="#f0f7f2"/><g transform="translate(104 104) scale(2)" fill="none" stroke="#a9d9ba" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></g></svg>',
)}`;

const roleMeta: Record<string, { label: string }> = {
  farmer: { label: "Nông hộ" },
  consumer: { label: "Người mua" },
  cooperative: { label: "Hợp tác xã" },
  admin: { label: "Quản trị" },
};

function roleDisplay(role: string) {
  return roleMeta[role] ?? { label: role };
}

export function ForumPostCard({
  post,
  currentUserId,
  allowEditPost = false,
  viewMode = "current",
  readOnly = false,
  onRequireAuth,
}: {
  post: ForumPost;
  currentUserId?: string;
  allowEditPost?: boolean;
  viewMode?: "current" | "list";
  /** Khách: ẩn ô bình luận, chỉ để nút "Bình luận" cạnh số bình luận. */
  readOnly?: boolean;
  /** Khi readOnly, bấm vào link sẽ gọi hàm này (toast + redirect login) */
  onRequireAuth?: () => void;
}) {
  const [commentDraft, setCommentDraft] = useState("");
  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [editExistingImages, setEditExistingImages] = useState(post.images);
  const [editImageFiles, setEditImageFiles] = useState<File[]>([]);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [commentMenuOpenId, setCommentMenuOpenId] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [deletePostOpen, setDeletePostOpen] = useState(false);
  const [deleteCommentId, setDeleteCommentId] = useState<string | null>(null);
  const [listCommentsOpen, setListCommentsOpen] = useState(false);
  const postMenuRef = useRef<HTMLDivElement | null>(null);

  const {
    data: commentsPages,
    isLoading: commentsLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useForumCommentsInfiniteQuery(post.id);
  const me = useAuthStore((st) => st.user);
  const createComment = useCreateForumCommentMutation(post.id);
  const updateComment = useUpdateForumCommentMutation(post.id);
  const deleteComment = useDeleteForumCommentMutation(post.id);
  const updatePost = useUpdateForumPostMutation();
  const deletePost = useDeleteForumPostMutation();

  const isPostOwner = Boolean(currentUserId && post.authorUserId === currentUserId);
  const comments = useMemo(
    () => mergeForumCommentPages(commentsPages?.pages),
    [commentsPages?.pages],
  );
  const totalCommentRows =
    commentsPages?.pages?.[0]?.pagination.total ?? post.commentCount;
  const olderRemaining = Math.max(0, totalCommentRows - comments.length);
  const nextCommentChunk = Math.min(FORUM_COMMENT_PAGE_SIZE, olderRemaining);

  const authorRole = roleDisplay(post.author.role);
  const showCompactComments = viewMode === "list" && listCommentsOpen;

  const submitComment = () => {
    const t = commentDraft.trim();
    if (!t) return;
    createComment.mutate(t, {
      onSuccess: () => setCommentDraft(""),
    });
  };

  const savePost = async () => {
    const title = editTitle.trim();
    const content = editContent.trim();
    if (!title || !content) return;

    let images = editExistingImages.map((img) => ({
      objectKey: img.objectKey,
      url: img.url,
    }));

    if (editImageFiles.length > 0) {
      const { items } = await uploadService.uploadImages(editImageFiles);
      const mapped = items
        .filter((item) => item.success && item.forumImage)
        .map((item) => item.forumImage);

      if (mapped.length !== editImageFiles.length) {
        throw new Error("Một số ảnh chưa tải lên được. Vui lòng thử lại.");
      }

      images = mapped;
    }

    updatePost.mutate(
      {
        postId: post.id,
        payload: {
          title,
          content,
          labels: [...post.labels],
          images,
        },
      },
      {
        onSuccess: () => {
          setEditingPost(false);
          showAppToast({ message: "Đã cập nhật bài viết", type: "success" });
        },
      },
    );
  };

  const handleDeletePost = () => {
    deletePost.mutate(post.id, {
      onSuccess: () => {
        setDeletePostOpen(false);
        showAppToast({ message: "Đã xóa bài viết", type: "success" });
      },
    });
  };

  const handleDeleteComment = (commentId: string) => {
    deleteComment.mutate(commentId, {
      onSuccess: () => {
        setDeleteCommentId(null);
        showAppToast({ message: "Đã xóa bình luận", type: "success" });
      },
    });
  };

  useEffect(() => {
    if (!postMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-slot="alert-dialog"]')) return;
      if (!postMenuRef.current) return;
      if (!postMenuRef.current.contains(target)) {
        setPostMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPostMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [postMenuOpen]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-slot="alert-dialog"]')) return;
      if (!target?.closest("[data-comment-menu]")) {
        setCommentMenuOpenId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <div className="flex items-start gap-3">
                <div className="shrink-0">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(142,30%,90%)] text-[hsl(142,71%,38%)]">
                    <UserRound className="h-6 w-6" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-medium text-foreground truncate" title={post.author.fullName}>
                      {post.author.fullName}
                    </div>
                    <Badge className="h-5 shrink-0 border border-border bg-white text-xs text-foreground hover:bg-white">
                      {authorRole.label}
                    </Badge>
                  </div>
                  <div
                    className="text-xs text-muted-foreground mt-0.5"
                    title={formatDateTimeVN(post.createdAt)}
                  >
                    {formatRelativeTimeVN(post.createdAt)}
                  </div>
                </div>
              </div>

              {editingPost && allowEditPost && isPostOwner ? (
                <div className="space-y-2">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="my-0 font-semibold"
                  />
                </div>
              ) : (
                <CardTitle className="mt-2 text-base font-semibold leading-snug">{post.title}</CardTitle>
              )}

              <div className="mt-1 flex flex-wrap gap-1.5">
                {post.labels.map((slug) => (
                  <Badge
                    key={slug}
                    variant="secondary"
                    className="rounded-sm border border-border/70 bg-muted/50 px-1.5 py-1 text-xs font-medium leading-none text-foreground/75 shadow-none hover:bg-muted/70"
                  >
                    {forumSlugToLabel(slug)}
                  </Badge>
                ))}
              </div>
            </div>
            {isPostOwner && (
              <div className="flex shrink-0 gap-1">
                {allowEditPost && !editingPost && (
                  <div className="relative" ref={postMenuRef}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2"
                      title="Tùy chọn bài viết"
                      aria-label="Tùy chọn bài viết"
                      onClick={() => setPostMenuOpen((v) => !v)}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    {postMenuOpen && (
                      <div className="absolute right-0 z-20 mt-1 min-w-28 rounded-md border bg-background p-1 shadow-md">
                        <button
                          type="button"
                          className="flex w-full items-center justify-start rounded-sm px-2 py-1.5 text-xs hover:bg-muted"
                          onClick={() => {
                            setEditTitle(post.title);
                            setEditContent(post.content);
                            setEditExistingImages(post.images);
                            setEditImageFiles([]);
                            setEditingPost(true);
                            setPostMenuOpen(false);
                          }}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="flex w-full cursor-pointer items-center justify-start rounded-sm px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                          disabled={deletePost.isPending}
                          onClick={() => {
                            setPostMenuOpen(false);
                            setDeletePostOpen(true);
                          }}
                        >
                          Xóa
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {allowEditPost && editingPost && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => void savePost()}
                      disabled={updatePost.isPending}
                    >
                      Lưu
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setEditingPost(false)}
                    >
                      Hủy
                    </Button>
                  </>
                )}
                {!allowEditPost && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 cursor-pointer px-2 text-destructive hover:text-destructive"
                    disabled={deletePost.isPending}
                    onClick={() => setDeletePostOpen(true)}
                    aria-label="Xóa bài viết"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className={cn("space-y-3", viewMode === "list" && "space-y-2")}>
          {editingPost && allowEditPost && isPostOwner ? (
            <div className="space-y-3">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={5}
                className="text-sm"
              />
              {editExistingImages.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Ảnh hiện có</p>
                  <Image.PreviewGroup>
                    <div className="flex flex-wrap gap-3">
                      {editExistingImages.map((img, index) => (
                        <div
                          key={img.id}
                          className="relative h-64 w-64 overflow-hidden rounded-md border bg-muted"
                        >
                          <Image
                            src={img.url}
                            alt="Ảnh hiện có"
                            fallback={IMAGE_FALLBACK}
                            width={256}
                            height={256}
                            className="h-full w-full object-cover"
                            classNames={{
                              root: "!h-64 !w-64",
                              image: "!h-64 !w-64 !rounded-md !object-cover",
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditExistingImages((prev) =>
                                prev.filter((_, i) => i !== index),
                              )
                            }
                            className="absolute right-0.5 top-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-destructive shadow-sm hover:bg-destructive hover:text-white"
                            aria-label="Xóa ảnh cũ"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </Image.PreviewGroup>
                </div>
              )}
              <ForumPostImagePicker
                files={editImageFiles}
                onFilesChange={setEditImageFiles}
                className="rounded-lg border border-dashed border-border p-3"
              />
            </div>
          ) : (
            <div>
              <p
                className={cn(
                  "whitespace-pre-line text-left text-sm leading-6",
                  viewMode === "list" && "line-clamp-2 leading-5",
                )}
              >
                {post.content}
              </p>
            </div>
          )}

          {viewMode !== "list" && !editingPost && post.images.length > 0 && (
            <Image.PreviewGroup>
              <div className="flex flex-wrap gap-3">
                {post.images.map((img) => (
                  <Image
                    key={img.id}
                    src={img.url}
                    alt="Ảnh bài viết"
                    fallback={IMAGE_FALLBACK}
                    width={256}
                    height={256}
                    className="h-64 w-64 overflow-hidden rounded-md border bg-muted object-cover"
                    classNames={{
                      root: "!h-64 !w-64 !overflow-hidden !rounded-md !border !border-border",
                      image: "!h-64 !w-64 !rounded-md !object-cover",
                    }}
                  />
                ))}
              </div>
            </Image.PreviewGroup>
          )}

          <div className="flex min-h-9 flex-wrap items-center gap-x-4">
          {viewMode === "list" ? (
            <button
              type="button"
              onClick={() => setListCommentsOpen((open) => !open)}
              className="flex items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground"
            >
              <MessageCircle className="h-4 w-4" />
              {post.commentCount} bình luận
            </button>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MessageCircle className="h-4 w-4" />
              {post.commentCount} bình luận
              {commentsLoading && <span className="text-xs">(đang tải…)</span>}
            </div>
          )}
          {readOnly && (
            <button
              type="button"
              onClick={() => onRequireAuth?.()}
              className="min-h-9 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Bình luận
            </button>
          )}
          </div>

          {(viewMode !== "list" || showCompactComments) && comments.length > 0 && (
            <div className="space-y-3 border-t pt-3">
              {hasNextPage && (
                <div className="flex justify-center pb-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    disabled={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                  >
                    {isFetchingNextPage
                      ? "Đang tải…"
                      : `Xem thêm ${nextCommentChunk} bình luận trước đó`}
                  </Button>
                </div>
              )}
              {comments.map((comment) => {
                const cr = roleDisplay(comment.author.role);
                const isCommentOwner =
                  Boolean(currentUserId) &&
                  comment.authorUserId === currentUserId;

                return (
                  <div
                    key={comment.id}
                    className="flex min-w-0 items-start gap-2.5"
                  >
                    <UserAvatar name={comment.author.fullName} className="size-9" />
                    <div className="min-w-0 flex-1 space-y-0.5 rounded-2xl rounded-tl-md bg-muted/70 px-3.5 py-2.5">
                    <div className="flex min-w-0 w-full items-center gap-2 text-xs">
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                        <span
                          className="truncate text-sm font-semibold"
                          title={comment.author.fullName}
                        >
                          {comment.author.fullName}
                        </span>
                        <span className="text-muted-foreground">
                          {cr.label} ·{" "}
                          <time
                            dateTime={comment.createdAt}
                            title={formatDateTimeVN(comment.createdAt)}
                          >
                            {formatRelativeTimeVN(comment.createdAt)}
                          </time>
                        </span>
                      </span>
                      {isCommentOwner && (
                        <div className="ml-auto flex shrink-0 gap-1">
                          {editingCommentId !== comment.id ? (
                            <div className="relative" data-comment-menu>
                              <button
                                type="button"
                                className={cn(
                                  buttonVariants({ variant: "ghost", size: "sm" }),
                                  "h-6 w-6 cursor-pointer p-0",
                                )}
                                aria-label="Tùy chọn bình luận"
                                onClick={() =>
                                  setCommentMenuOpenId((prev) =>
                                    prev === comment.id ? null : comment.id,
                                  )
                                }
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                              {commentMenuOpenId === comment.id && (
                                <div className="absolute right-0 z-20 mt-1 min-w-24 rounded-md border bg-background p-1 shadow-md">
                                  <button
                                    type="button"
                                    className="flex w-full cursor-pointer items-center justify-start rounded-sm px-2 py-1.5 text-xs hover:bg-muted"
                                    onClick={() => {
                                      setEditingCommentId(comment.id);
                                      setEditCommentText(comment.content);
                                      setCommentMenuOpenId(null);
                                    }}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    className="flex w-full cursor-pointer items-center justify-start rounded-sm px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                                    disabled={deleteComment.isPending}
                                    onClick={() => {
                                      setCommentMenuOpenId(null);
                                      setDeleteCommentId(comment.id);
                                    }}
                                  >
                                    Xóa
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                className="h-6 text-xs"
                                onClick={() => {
                                  const t = editCommentText.trim();
                                  if (!t) return;
                                  updateComment.mutate(
                                    { commentId: comment.id, content: t },
                                    {
                                      onSuccess: () => {
                                        setEditingCommentId(null);
                                        showAppToast({
                                          message: "Đã cập nhật bình luận",
                                          type: "success",
                                        });
                                      },
                                    },
                                  );
                                }}
                                disabled={updateComment.isPending}
                              >
                                Lưu
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 text-xs"
                                onClick={() => setEditingCommentId(null)}
                              >
                                Hủy
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    {editingCommentId === comment.id ? (
                      <Textarea
                        value={editCommentText}
                        onChange={(e) => setEditCommentText(e.target.value)}
                        rows={2}
                        className="text-sm"
                      />
                    ) : (
                      <p className="whitespace-pre-wrap wrap-anywhere text-sm leading-6">
                        {comment.content}
                      </p>
                    )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === "list" && showCompactComments && comments.length === 0 && commentsLoading && (
            <div className="border-t pt-3 text-sm text-muted-foreground">
              Đang tải bình luận…
            </div>
          )}

          {(viewMode !== "list" || showCompactComments) && !readOnly && (
            <form
              className="flex items-center gap-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                submitComment();
              }}
            >
              <UserAvatar
                name={me?.fullName}
                src={me?.avatarUrl}
                className="size-9"
              />
              <div className="flex min-w-0 flex-1 items-center rounded-full border bg-muted/60 py-1 pl-4 pr-1 transition-colors focus-within:border-primary focus-within:bg-card">
                <input
                  type="text"
                  placeholder="Viết bình luận"
                  aria-label="Viết bình luận"
                  autoComplete="off"
                  className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Gửi bình luận"
                  title="Gửi bình luận"
                  disabled={createComment.isPending || !commentDraft.trim()}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:bg-transparent disabled:text-muted-foreground"
                >
                  <Send className="size-4.5" aria-hidden />
                </button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deletePostOpen} onOpenChange={setDeletePostOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa bài viết này?</AlertDialogTitle>
            <AlertDialogDescription>
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deletePost.isPending}
              onClick={() => handleDeletePost()}
            >
              {deletePost.isPending ? "Đang xóa..." : "Xóa"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleteCommentId !== null}
        onOpenChange={(open) => !open && setDeleteCommentId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa bình luận này?</AlertDialogTitle>
            <AlertDialogDescription>
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteComment.isPending}
              onClick={() => {
                if (deleteCommentId) handleDeleteComment(deleteCommentId);
              }}
            >
              {deleteComment.isPending ? "Đang xóa..." : "Xóa"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}
