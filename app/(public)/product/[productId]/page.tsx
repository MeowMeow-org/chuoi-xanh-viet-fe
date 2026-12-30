"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import { isAxiosError } from "axios";
import ConsumerLayout from "@/components/layout/ConsumerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getSaleUnitTracePublicUrl } from "@/lib/tracePublicUrl";
import { stripSaleUnitAppendedDescription } from "@/lib/stripSaleUnitAppendedDescription";
import { toast } from "@/components/ui/toast";
import { shopService } from "@/services/shop/shopService";
import { reviewService } from "@/services/review/reviewService";
import { chatService } from "@/services/chat/chatService";
import { useCartStore } from "@/store/useCartStore";
import { cn } from "@/lib/utils";
import type { ShopReview } from "@/services/review";
import { BackLink } from "@/components/shared/BackLink";
import { ErrorState } from "@/components/shared/ErrorState";
import { ListSkeleton } from "@/components/shared/Skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductRatingBadge } from "@/components/product/product-rating-badge";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/useAuthStore";
import type { ProductFarmLocationDialogProps } from "@/components/maps/ProductFarmLocationDialog";

const ProductFarmLocationDialog = dynamic<ProductFarmLocationDialogProps>(
  () => import("@/components/maps/ProductFarmLocationDialog"),
  { ssr: false },
);

const formatPrice = (price: number | string) => {
  const num = typeof price === "string" ? Number(price) : price;
  return Number.isFinite(num) ? num.toLocaleString("vi-VN") : "0";
};

const toNumber = (v: number | string | null | undefined) => {
  if (v === null || v === undefined) return 0;
  const num = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(num) ? num : 0;
};

function shopInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "?";
}

function formatJoinedAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const years = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  if (years >= 1) return `${years} năm trước`;
  const months = Math.floor(diff / (30 * 24 * 60 * 60 * 1000));
  if (months >= 1) return `${months} tháng trước`;
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  if (days >= 1) return `${days} ngày trước`;
  return "Gần đây";
}

function formatActivityAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} ngày trước`;
  return formatJoinedAgo(iso);
}

function ReviewStarsRow({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "h-3 w-3",
            i <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30",
          )}
        />
      ))}
    </span>
  );
}

export default function PublicProductPage() {
  const { productId } = useParams<{ productId: string }>();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [farmMapOpen, setFarmMapOpen] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const bringToFront = useCartStore((s) => s.bringToFront);
  const setSelectedProductIds = useCartStore((s) => s.setSelectedProductIds);
  const requireAuth = useRequireAuth();
  const role = useAuthStore((s) => s.user?.role);
  const queryClient = useQueryClient();
  const isConsumer = role === "consumer";

  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["public-product", productId],
    queryFn: () => 
      shopService.getPublicProductById(productId as string, {
        skipErrorToast: true,
      }),
    enabled: !!productId,
  });

  const shopId = product?.shop?.id;

  const shopDetailQuery = useQuery({
    queryKey: ["consumer-product-shop-panel", shopId],
    queryFn: () => shopService.getShopById(shopId as string),
    enabled: !!shopId,
  });

  const shopProductsMetaQuery = useQuery({
    queryKey: ["consumer-product-shop-products-meta", shopId],
    queryFn: () => shopService.getPublicProducts({ shopId: shopId as string, limit: 1 }),
    enabled: !!shopId,
  });

  const productReviewsQuery = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: () =>
      reviewService.listByProduct(productId as string, { page: 1, limit: 30 }),
    enabled: !!productId,
  });

  const openChatMutation = useMutation({
    mutationFn: (peerUserId: string) => chatService.openConversation(peerUserId),
    onSuccess: (conversation) => {
      const msgRoute =
        role === "farmer"
          ? "/farmer/messages"
          : role === "cooperative"
            ? "/cooperative/messages"
            : "/consumer/messages";
      void queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
      router.push(`${msgRoute}?c=${conversation.id}`);
    },
  });

  if (isLoading) {
    return (
      <ConsumerLayout>
        <div className="container space-y-4 py-6 pb-20" role="status">
          <span className="sr-only">Đang tải sản phẩm…</span>
          <Skeleton className="h-6 w-28" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
            <Skeleton className="aspect-[4/3] w-full rounded-xl sm:aspect-square" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </ConsumerLayout>
    );
  }

  if (!product) {
    const notFound = 
      !isError ||
      // 422: mã sản phẩm trên link sai định dạng
      (isAxiosError(error) &&
        [404, 422].includes(error.response?.status ?? 0));
    return (
      <ConsumerLayout>
        <div className="container space-y-4 py-6 pb-20">
          <BackLink href="/marketplace">Chợ nông sản</BackLink>
          {notFound ? (
            <p className="rounded-xl border border-dashed border-border bg-white px-4 py-12 text-center text-sm text-muted-foreground">
              Sản phẩm không còn hoặc đã gỡ bỏ.
            </p>
          ) : (
            <ErrorState
              message="Không tải được sản phẩm."
              onRetry={() => void refetch()}
            />
          )}
        </div>
      </ConsumerLayout>
    );
  }

  const stock = toNumber(product.stockQty);
  const outOfStock = stock <= 0;
  const unitLabel = product.unit ?? "đơn vị";
  const certs = (product.shop.certifications as string[] | null) ?? [];
  const shopPanel = shopDetailQuery.data;
  const reviewMeta = productReviewsQuery.data?.meta;
  const reviewItems: ShopReview[] = productReviewsQuery.data?.items ?? [];
  const chatPeerId = product.shop.farm?.ownerUserId;
  const farmPlaceLabel = product.shop.farm?.province
    ? `${product.shop.farm.district ? `${product.shop.farm.district}, ` : ""}${product.shop.farm.province}`
    : "Đang cập nhật";

  const tracePublicUrl = product.saleUnit
    ? getSaleUnitTracePublicUrl(product.saleUnit)
    : "";
  const hasTraceInfoCard = Boolean(product.saleUnit && tracePublicUrl.length > 0);

  const descriptionForDisplay = stripSaleUnitAppendedDescription(product.description);

  const addToCart = () => {
    if (
      !requireAuth({
        role: "consumer",
        guestMessage: "Đăng nhập để thêm vào giỏ hàng",
        wrongRoleMessage: "Chỉ tài khoản người mua mới có thể đặt hàng",
      })
    )
      return;
    if (!product.shop) return;
    addItem(
      {
        productId: product.id,
        productName: product.name,
        price: Number(product.price),
        unit: product.unit ?? "đơn vị",
        shopId: product.shop.id,
        shopName: product.shop.name,
        stockQty: stock,
        imageUrl: product.imageUrl,
      },
      qty,
    );
    bringToFront(product.id);
    toast.success("Đã thêm!", {
      description: `${product.name} x${qty} trong giỏ của bạn.`,
    });
  };

  const buyNow = () => {
    if (
      !requireAuth({
        role: "consumer",
        guestMessage: "Đăng nhập để mua hàng",
        wrongRoleMessage: "Chỉ tài khoản người mua mới có thể mua hàng",
      })
    )
      return;
    if (!product.shop || outOfStock) return;
    addItem(
      {
        productId: product.id,
        productName: product.name,
        price: Number(product.price),
        unit: product.unit ?? "đơn vị",
        shopId: product.shop.id,
        shopName: product.shop.name,
        stockQty: stock,
        imageUrl: product.imageUrl,
      },
      qty,
    );
    bringToFront(product.id);
    setSelectedProductIds([product.id]);
    router.push("/consumer/cart");
  };

  const messageFarmer = () => {
    if (!requireAuth({ guestMessage: "Đăng nhập để nhắn nông hộ" })) return;
    const peerUserId = product.shop.farm?.ownerUserId;
    if (!peerUserId) {
      toast.error("Không tìm thấy nông hộ gian hàng này");
      return;
    }
    openChatMutation.mutate(peerUserId);
  };

  const quantityStepper = (
    <div className="flex h-11 shrink-0 items-center rounded-lg border border-border bg-white">
      <Button
        variant="ghost"
        size="icon"
        className="h-full w-10"
        aria-label="Giảm số lượng"
        onClick={() => setQty(Math.max(1, qty - 1))}
        disabled={qty <= 1}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span
        className="w-9 text-center text-sm font-semibold tabular-nums"
        aria-live="polite"
        aria-label={`Số lượng ${qty}`}
      >
        {qty}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-full w-10"
        aria-label="Tăng số lượng"
        onClick={() => setQty(Math.min(stock || qty + 1, qty + 1))}
        disabled={qty >= stock}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );

  const showBuyingActions = isConsumer || !role;

  return (
    <ConsumerLayout>
      <div
        className={cn(
          "container space-y-4 py-6 lg:pb-8",
          showBuyingActions ? "pb-40" : "pb-20",
        )}
      >
        <BackLink href="/marketplace">Chợ nông sản</BackLink>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-white shadow-sm sm:aspect-square">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              iconClassName="h-16 w-16"
              eager
            />
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {product.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <ProductRatingBadge
                  averageRating={product.averageRating}
                  reviewCount={product.reviewCount}
                  className="text-sm"
                />
                <span>{outOfStock ? "Hết hàng" : `Còn ${stock} ${unitLabel}`}</span>
              </div>
              {(product.shop.isVerified || certs.length > 0) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {product.shop.isVerified && (
                    <Badge variant="secondary" className="gap-1">
                      <ShieldCheck className="h-3 w-3" aria-hidden /> Đã xác minh
                    </Badge>
                  )}
                  {certs.map((c) => (
                    <Badge key={c} variant="outline">
                      {c}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <p className="text-3xl font-bold tracking-tight text-primary">
              {formatPrice(product.price)}đ
              <span className="ml-1 text-base font-normal tracking-normal text-muted-foreground">
                /{unitLabel}
              </span>
            </p>

            {showBuyingActions && (
              <div className="hidden gap-3 lg:flex">
                {quantityStepper}
                <Button
                  variant="outline"
                  className="h-11 flex-1 gap-2 border-primary/40 text-primary hover:bg-primary/5 hover:text-primary"
                  onClick={addToCart}
                  disabled={outOfStock}
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden />
                  Thêm vào giỏ
                </Button>
                <Button className="h-11 flex-1" onClick={buyNow} disabled={outOfStock}>
                  Mua ngay
                </Button>
              </div>
            )}

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-bold">Thông tin sản phẩm</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">
                {descriptionForDisplay || "Nhà vườn chưa mô tả chi tiết."}
              </p>
              <dl className="grid gap-x-6 gap-y-3 pt-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Nơi canh tác</dt>
                  <dd className="font-medium">{farmPlaceLabel}</dd>
                  <dd>
                    <button
                      type="button"
                      onClick={() => setFarmMapOpen(true)}
                      className="mt-1 inline-flex min-h-8 items-center gap-1.5 rounded-md font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <MapPin className="h-4 w-4" aria-hidden />
                      Xem bản đồ và chỉ đường
                    </button>
                  </dd>
                </div>
                {product.season && (
                  <div>
                    <dt className="text-muted-foreground">Mùa vụ</dt>
                    <dd className="font-medium">{product.season.cropName}</dd>
                    <dd className="text-muted-foreground">{product.season.code}</dd>
                  </div>
                )}
              </dl>
            </section>

            {hasTraceInfoCard && (
              <Card>
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className="shrink-0 rounded-lg border border-border bg-white p-1.5"
                    role="img"
                    aria-label="Mã QR mở trang truy xuất lô"
                  >
                    <QRCodeSVG value={tracePublicUrl} size={96} level="M" marginSize={1} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base font-bold">Truy xuất nguồn gốc</h2>
                    <p className="text-sm text-muted-foreground">
                      Quét mã QR hoặc mở liên kết để xem nhật ký canh tác của lô này.
                    </p>
                    <a
                      href={tracePublicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Xem nhật ký lô
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div className="grid gap-5 pt-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
          <section className="space-y-3">
            <h2 className="text-base font-bold">Gian hàng</h2>
            <Card>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {shopInitials(product.shop.name)}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/shop/${product.shop.id}`}
                      className="font-semibold hover:text-primary"
                    >
                      {product.shop.name}
                    </Link>
                    {shopPanel?.updated_at && (
                      <p className="text-xs text-muted-foreground">
                        Hoạt động {formatActivityAgo(shopPanel.updated_at)}
                      </p>
                    )}
                  </div>
                </div>

                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Đánh giá</dt>
                    <dd className="font-medium">
                      {shopPanel?.average_rating != null
                        ? `${shopPanel.average_rating.toFixed(1)}/5`
                        : "Chưa có"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Sản phẩm đang bán</dt>
                    <dd className="font-medium">
                      {shopProductsMetaQuery.data?.meta.total ?? "—"}
                    </dd>
                  </div>
                </dl>

                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    className="h-10 gap-2"
                    disabled={!chatPeerId || openChatMutation.isPending}
                    onClick={messageFarmer}
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden />
                    Nhắn nông hộ
                  </Button>
                  <Link
                    href={`/shop/${product.shop.id}`}
                    className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-2")}
                  >
                    <Store className="h-4 w-4" aria-hidden />
                    Xem gian hàng
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold">
              Đánh giá
              {reviewMeta && (
                <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                  ({reviewMeta.total})
                </span>
              )}
            </h2>
            {productReviewsQuery.isLoading ? (
              <ListSkeleton rows={2} avatar label="Đang tải đánh giá" />
            ) : productReviewsQuery.isError ? (
              <ErrorState
                message="Không tải được đánh giá."
                onRetry={() => void productReviewsQuery.refetch()}
              />
            ) : reviewItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-white px-4 py-10 text-center text-sm text-muted-foreground">
                Chưa có đánh giá nào cho sản phẩm này.
              </p>
            ) : (
              <ul className="space-y-3">
                {reviewItems.map((r) => (
                  <li key={r.id}>
                    <Card>
                      <CardContent className="flex items-start gap-3 p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
                          {r.reviewer.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element -- reviewer avatar URL
                            <img src={r.reviewer.avatarUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            (r.reviewer.fullName?.trim()?.[0] ?? "?").toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">
                              {r.reviewer.fullName || "Người mua ẩn danh"}
                            </span>
                            {r.isVerifiedPurchase && (
                              <Badge variant="secondary">Đã mua hàng</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <ReviewStarsRow rating={r.rating} />
                            <span className="text-xs text-muted-foreground">
                              {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                            </span>
                          </div>
                          {r.comment && (
                            <p className="pt-1 text-sm leading-relaxed text-foreground/80">
                              {r.comment}
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <ProductFarmLocationDialog
        open={farmMapOpen}
        onOpenChange={setFarmMapOpen}
        placeLabel={farmPlaceLabel}
        farmLat={product.shop.farm?.latitude ?? null}
        farmLng={product.shop.farm?.longitude ?? null}
        farmName={product.shop.farm?.name ?? product.shop.name}
      />

      {/* Thanh mua hàng cố định trên điện thoại, nằm trên thanh điều hướng dưới */}
      {showBuyingActions && (
        <div className="fixed inset-x-0 bottom-[56px] z-40 border-t border-border bg-white py-3 lg:hidden">
          <div className="container flex items-center gap-2">
            {quantityStepper}
            <Button
              variant="outline"
              className="h-11 w-11 shrink-0 border-primary/40 text-primary"
              aria-label="Thêm vào giỏ"
              onClick={addToCart}
              disabled={outOfStock}
            >
              <ShoppingCart className="h-5 w-5" />
            </Button>
            <Button className="h-11 flex-1" onClick={buyNow} disabled={outOfStock}>
              Mua ngay
            </Button>
          </div>
        </div>
      )}
    </ConsumerLayout>
  );
}
