"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { ErrorState } from "@/components/shared/ErrorState";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shared/PageHeader";
import { ListSkeleton } from "@/components/shared/Skeletons";
import { toast } from "@/components/ui/toast";
import { orderService } from "@/services/order/orderService";
import type { Order, OrderStatus } from "@/services/order";
import { ProductImage } from "@/components/product/ProductImage";

const statusMap: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: "Chờ xác nhận", color: "bg-yellow-100 text-yellow-800" },
  confirmed: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-800" },
  shipping: { label: "Đang giao", color: "bg-purple-100 text-purple-800" },
  delivered: { label: "Đã giao", color: "bg-green-100 text-green-800" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-800" },
};

const paymentLabel: Record<string, string> = {
  cod: "COD",
  vnpay: "VNPay",
  payos: "PayOS",
};

const paymentStatusLabel: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  failed: "Thất bại",
  refunded: "Đã hoàn tiền",
};

const tabs: Array<{ label: string; status: OrderStatus | null }> = [
  { label: "Tất cả", status: null },
  { label: "Chờ xác nhận", status: "pending" },
  { label: "Đã xác nhận", status: "confirmed" },
  { label: "Đang giao", status: "shipping" },
  { label: "Đã giao", status: "delivered" },
  { label: "Đã hủy", status: "cancelled" },
];

const formatNumber = (v: number | string) => {
  const num = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(num) ? num.toLocaleString("vi-VN") : "0";
};

const SHIPPING_FEE = 15000;

const SHOP_ORDERS_KEY = "farmer-shop-orders";

function nextActionsFor(status: OrderStatus): Array<{
  next: OrderStatus;
  label: string;
  variant: "default" | "outline" | "destructive";
}> {
  switch (status) {
    case "pending":
      return [
        { next: "confirmed", label: "Xác nhận", variant: "default" },
        { next: "cancelled", label: "Hủy đơn", variant: "destructive" },
      ];
    case "confirmed":
      return [
        { next: "shipping", label: "Giao hàng", variant: "default" },
        { next: "cancelled", label: "Hủy đơn", variant: "destructive" },
      ];
    case "shipping":
      return [{ next: "delivered", label: "Đã giao", variant: "default" }];
    default:
      return [];
  }
}

export default function FarmerOrdersPage() {
  const [activeTab, setActiveTab] = useState<OrderStatus | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [SHOP_ORDERS_KEY, activeTab],
    queryFn: () =>
      orderService.getShopOrders({
        page: 1,
        limit: 50,
        status: activeTab ?? undefined,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: OrderStatus;
    }) => orderService.updateOrderStatus(orderId, status),
    onSuccess: () => {
      toast.success("Đã cập nhật trạng thái đơn");
      queryClient.invalidateQueries({ queryKey: [SHOP_ORDERS_KEY] });
    },
  });

  const orders: Order[] = data?.items ?? [];

  return (
    <div className="container space-y-4 py-6 pb-24 md:pb-10">
      <PageHeader
        title="Đơn hàng gian hàng"
        description="Đơn từ khách mua tại các gian hàng của bạn."
      />

      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b">
        {tabs.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={activeTab === t.status}
            className={cn(
              "-mb-px min-h-10 shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors",
              activeTab === t.status
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setActiveTab(t.status)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <ListSkeleton rows={3} label="Đang tải đơn hàng" />
      ) : isError ? (
        <ErrorState
          message="Không tải được đơn hàng."
          onRetry={() => void refetch()}
        />
      ) : orders.length === 0 ? (
        <div className="py-12 text-center">
          <Package className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">Chưa có đơn hàng nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const status = statusMap[order.status];
            const total = Number(order.totalAmount) + SHIPPING_FEE;
            const actions = nextActionsFor(order.status);
            return (
              <Card key={order.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {order.shop?.name ?? "Gian hàng"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString("vi-VN")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Mã đơn: {order.id.slice(0, 8)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className={`${status.color} text-xs`}>
                        {status.label}
                      </Badge>
                      <span className="text-right text-xs text-muted-foreground">
                        {paymentLabel[order.paymentMethod] ??
                          order.paymentMethod}
                        {" · "}
                        {paymentStatusLabel[order.paymentStatus] ??
                          order.paymentStatus}
                      </span>
                    </div>
                  </div>

                  {(order.shippingName || order.shippingPhone) && (
                    <p className="text-xs text-muted-foreground">
                      Khách:{" "}
                      {[order.shippingName, order.shippingPhone]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {order.shippingAddress && (
                    <p className="text-xs text-muted-foreground">
                      Giao đến: {order.shippingAddress}
                    </p>
                  )}

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted/50">
                          {item.product.imageUrl ? (
                            <ProductImage
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <span className="flex-1 truncate">
                          {item.product.name} x{formatNumber(item.qty)}
                        </span>
                        <span className="shrink-0 font-medium">
                          {formatNumber(item.lineTotal)}đ
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm text-muted-foreground">
                      Tổng (đã gồm ship{" "}
                      {SHIPPING_FEE.toLocaleString("vi-VN")}
                      đ)
                    </span>
                    <span className="font-bold text-primary">
                      {total.toLocaleString("vi-VN")}đ
                    </span>
                  </div>

                  {(order.settledAt != null && order.sellerPayout != null) ||
                  (order.estimatedSellerPayout != null &&
                    order.status !== "cancelled") ? (
                    <div className="space-y-1 rounded-md bg-muted/40 px-3 py-2 text-xs">
                      {order.settledAt != null &&
                      order.sellerPayout != null ? (
                        <>
                          <p className="font-medium text-primary">
                            Thực nhận (đã chốt):{" "}
                            {formatNumber(order.sellerPayout)}đ
                          </p>
                          {order.commissionAmount != null ? (
                            <p className="text-muted-foreground">
                              Phí sàn: {formatNumber(order.commissionAmount)}đ
                            </p>
                          ) : null}
                        </>
                      ) : null}
                      {order.estimatedSellerPayout != null &&
                      order.status !== "delivered" &&
                      order.status !== "cancelled" ? (
                        <p className="text-muted-foreground">
                          Dự kiến nhận:{" "}
                          {formatNumber(order.estimatedSellerPayout)}đ
                          {order.estimatedCommissionAmount != null
                            ? ` · Phí sàn dự kiến: ${formatNumber(order.estimatedCommissionAmount)}đ`
                            : ""}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {actions.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {actions.map((a) => (
                        <Button
                          key={a.next}
                          size="sm"
                          variant={a.variant}
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              orderId: order.id,
                              status: a.next,
                            })
                          }
                        >
                          {statusMutation.isPending &&
                          statusMutation.variables?.orderId === order.id
                            ? "Đang xử lý..."
                            : a.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

