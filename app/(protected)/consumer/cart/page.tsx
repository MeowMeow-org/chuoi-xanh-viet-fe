'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import ConsumerLayout from '@/components/layout/ConsumerLayout';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Store,
  ChevronUp,
  Package,
  Info,
  Check,
  AlertCircle,
  X
} from 'lucide-react';
import { groupCartByShop, useCartStore } from '@/store/useCartStore';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { PageHeader } from "@/components/shared/PageHeader";
import { ProductImage } from "@/components/product/ProductImage";

const SHIPPING_FEE_PER_SHOP = 15000;

export default function ConsumerCartPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const hasHydrated = useCartStore((s) => s.hasHydrated);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const removeItems = (ids: string[]) => ids.forEach(removeItem);
  const selectedProductIds = useCartStore((s) => s.selectedProductIds);
  const toggleSelectItem = useCartStore((s) => s.toggleSelectItem);
  const setSelectedProductIds = useCartStore((s) => s.setSelectedProductIds);
  const [isSummaryExpand, setIsSummaryExpand] = useState(false);

  if (!hasHydrated) {
    return (
      <ConsumerLayout>
        <div className='container py-32 flex flex-col items-center justify-center gap-6'>
          <div className='h-10 w-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin' />
          <p className='text-muted-foreground font-medium text-sm tracking-wide'>Đang chuẩn bị giỏ hàng của bạn...</p>
        </div>
      </ConsumerLayout>
    );
  }

  if (items.length === 0) {
    return (
      <ConsumerLayout>
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className='container py-20 text-center space-y-5'
        >
          <div className='bg-primary/[0.03] w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-2 border border-primary/5'>
            <ShoppingBag className='h-10 w-10 text-primary/30' />
          </div>
          <div className='space-y-3'>
            <h1 className='text-2xl font-bold tracking-tight'>Giỏ hàng của bạn đang trống</h1>
            <p className='text-muted-foreground max-w-xs mx-auto text-sm leading-relaxed'>
              Khám phá chợ nông sản ngay để ủng hộ nông dân và nhận những thực phẩm tươi sạch nhất nhé!
            </p>
          </div>
          <Link href='/marketplace' className={cn(buttonVariants({ variant: 'default' }), "px-6")}>
            Khám phá chợ ngay
          </Link>
        </motion.div>
      </ConsumerLayout>
    );
  }

  const groups = groupCartByShop(items);
  const allIds = items.map((i) => i.productId);
  const isAllSelected =
    allIds.length > 0 && allIds.every((id) => selectedProductIds.includes(id));
  const isNoneSelected = selectedProductIds.length === 0;

  const selectedItems = items.filter((i) =>
    selectedProductIds.includes(i.productId),
  );
  const selectedSubtotal = selectedItems.reduce(
    (s, i) => s + i.price * i.quantity,
    0,
  );
  const selectedGroups = groupCartByShop(selectedItems);
  const selectedShippingFee = selectedGroups.length * SHIPPING_FEE_PER_SHOP;
  const selectedTotal = selectedSubtotal + selectedShippingFee;
  const selectedQty = selectedItems.reduce((s, i) => s + i.quantity, 0);

  const handleToggleAll = () => {
    if (isAllSelected) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(allIds);
    }
  };

  const handleToggleShop = (shopItemIds: string[]) => {
    const allShopSelected = shopItemIds.every((id) =>
      selectedProductIds.includes(id),
    );
    if (allShopSelected) {
      setSelectedProductIds(
        selectedProductIds.filter((id) => !shopItemIds.includes(id)),
      );
    } else {
      const merged = Array.from(
        new Set([...selectedProductIds, ...shopItemIds]),
      );
      setSelectedProductIds(merged);
    }
  };

  const handleCheckout = () => {
    if (isNoneSelected) return;
    router.push('/consumer/checkout');
  };

  return (
    <ConsumerLayout>
      <div className='container py-6 pb-40 space-y-6'>
        <div className='flex flex-col gap-3'>
          <PageHeader
            title='Giỏ hàng'
            actions={
              <span className='text-xs md:text-sm font-semibold bg-primary/5 text-primary px-2 md:px-3 py-1 rounded-lg border border-primary/10'>
                {items.length} sản phẩm
              </span>
            }
          />
          {groups.length > 1 && (
            <div className='flex items-start gap-2 md:gap-3 bg-muted/30 p-3 md:p-3.5 rounded-xl md:rounded-2xl border border-border/50 text-muted-foreground'>
              <AlertCircle className='h-4 w-4 mt-0.5 shrink-0 text-amber-500' />
              <p className='text-xs font-medium leading-relaxed'>
                Đơn hàng sẽ được tách thành <span className='font-bold text-foreground'>{groups.length} kiện</span> theo từng gian hàng. <br className='hidden sm:block' /> Phí giao hàng tính riêng cho mỗi kiện giúp nông hộ vận chuyển tốt nhất.
              </p>
            </div>
          )}
        </div>

        <div className='grid gap-4'>
          <AnimatePresence mode='popLayout'>
            {groups.map((group, index) => {
              const groupItemIds = group.items.map((i) => i.productId);
              const allShopSelected = groupItemIds.every((id) =>
                selectedProductIds.includes(id),
              );
              const someShopSelected = groupItemIds.some((id) =>
                selectedProductIds.includes(id),
              );
              const groupSubtotal = group.items.reduce(
                (s, i) => s + i.price * i.quantity,
                0,
              );

              return (
                <motion.div
                  key={group.shopId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className='rounded-xl border bg-card shadow-sm'
                >
                  <div className='flex items-center justify-between border-b px-3 py-3 md:px-4'>
                    <div className='flex items-center gap-4'>
                      <div className='flex items-center gap-3'>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={allShopSelected ? true : someShopSelected ? "mixed" : false}
                          aria-label={`Chọn tất cả sản phẩm của ${group.shopName}`}
                          onClick={() => handleToggleShop(groupItemIds)}
                          className={cn(
                            "relative flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border transition-colors after:absolute after:-inset-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            someShopSelected ? "bg-primary border-primary" : "border-muted-foreground/50 bg-background hover:border-primary"
                          )}
                        >
                          {allShopSelected && <Check className='h-3.5 w-3.5 text-white stroke-[3px]' />}
                          {someShopSelected && !allShopSelected && <Minus className='h-3 w-3 text-white stroke-[3px]' />}
                        </button>
                        <div className='flex items-center gap-2 group'>
                          <Store className='h-4 w-4 text-primary' />
                          <Link
                            href={`/shop/${group.shopId}`}
                            className='font-semibold text-sm hover:text-primary transition-colors'
                          >
                            {group.shopName}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='divide-y'>
                    <AnimatePresence mode='popLayout'>
                      {group.items.map((item) => (
                        <motion.div
                          key={item.productId}
                          layout
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
                        >
                          <div className='flex items-center gap-3 px-3 py-4 md:gap-5 md:px-4'>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={selectedProductIds.includes(item.productId)}
                              aria-label={`Chọn ${item.productName}`}
                              onClick={() => toggleSelectItem(item.productId)}
                              className={cn(
                                "relative flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border transition-colors after:absolute after:-inset-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                selectedProductIds.includes(item.productId) ? "bg-primary border-primary" : "border-muted-foreground/50 bg-background hover:border-primary"
                              )}
                            >
                              {selectedProductIds.includes(item.productId) && <Check className='h-3.5 w-3.5 text-white stroke-[3px]' />}
                            </button>

                            <div className='relative h-16 w-16 md:h-20 md:w-20 rounded-lg bg-muted border border-border overflow-hidden shrink-0 group'>
                              {item.imageUrl ? (
                                <ProductImage
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  className='h-full w-full object-cover group-hover:scale-105 transition-transform duration-700'
                                />
                              ) : (
                                <div className='h-full w-full flex items-center justify-center'>
                                  <Package className='h-8 w-8 text-muted-foreground/10' />
                                </div>
                              )}
                            </div>

                            <div className='flex-1 min-w-0 py-1'>
                              <Link
                                href={`/product/${item.productId}`}
                                className='font-semibold text-sm md:text-base hover:text-primary transition-colors line-clamp-1 block'
                              >
                                {item.productName}
                              </Link>
                              <div className='flex items-center gap-3 mt-1 md:mt-1.5'>
                                <p className='text-xs md:text-sm text-primary font-semibold'>
                                  {item.price.toLocaleString('vi-VN')} đ
                                  <span className='text-muted-foreground font-normal ml-1 lowercase'>/ {item.unit}</span>
                                </p>
                              </div>

                              <div className='mt-2 flex items-center gap-3 sm:hidden'>
                                <div className='flex items-center border border-border rounded-lg h-10 bg-background'>
                                  <button
                                    type='button' aria-label={`Giảm số lượng ${item.productName}`} onClick={() => updateQuantity(item.productId, -1)}
                                    className='h-9 w-9 flex items-center justify-center rounded-md hover:bg-muted transition-all text-muted-foreground hover:text-foreground disabled:opacity-20'
                                    disabled={item.quantity <= 1}
                                  >
                                    <Minus className='h-3.5 w-3.5' />
                                  </button>
                                  <span className='w-6 text-center text-sm font-semibold'>
                                    {item.quantity}
                                  </span>
                                  <button
                                    type='button' aria-label={`Tăng số lượng ${item.productName}`} onClick={() => updateQuantity(item.productId, 1)}
                                    className='h-9 w-9 flex items-center justify-center rounded-md hover:bg-muted transition-all text-muted-foreground hover:text-foreground'
                                  >
                                    <Plus className='h-3.5 w-3.5' />
                                  </button>
                                </div>
                                <button
                                  onClick={() => removeItem(item.productId)}
                                  className='min-h-9 px-1 text-sm font-medium text-destructive'
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>

                            <div className='hidden sm:flex items-center gap-6 shrink-0'>
                              <div className='flex items-center border border-border rounded-lg h-10 p-1 bg-muted/20'>
                                <button
                                  type='button' aria-label={`Giảm số lượng ${item.productName}`} onClick={() => updateQuantity(item.productId, -1)}
                                  className='h-8 w-8 flex items-center justify-center rounded-md hover:bg-muted transition-all text-muted-foreground hover:text-foreground disabled:opacity-20'
                                  disabled={item.quantity <= 1}
                                >
                                  <Minus className='h-3.5 w-3.5' />
                                </button>
                                <span className='w-10 text-center text-sm font-semibold'>
                                  {item.quantity}
                                </span>
                                <button
                                  type='button' aria-label={`Tăng số lượng ${item.productName}`} onClick={() => updateQuantity(item.productId, 1)}
                                  className='h-8 w-8 flex items-center justify-center rounded-md hover:bg-muted transition-all text-muted-foreground hover:text-foreground'
                                >
                                  <Plus className='h-3.5 w-3.5' />
                                </button>
                              </div>

                              <div className='flex flex-col items-end min-w-[120px]'>
                                <p className='text-base font-semibold text-foreground'>
                                  {(item.price * item.quantity).toLocaleString('vi-VN')} đ
                                </p>
                                <button
                                  onClick={() => removeItem(item.productId)}
                                  className='flex items-center gap-1.5 mt-1.5 text-sm font-medium text-muted-foreground hover:text-destructive transition-colors'
                                >
                                  <Trash2 className='h-3 w-3' /> Xóa
                                </button>
                              </div>
                            </div>

                            <div className='sm:hidden flex flex-col items-end shrink-0'>
                              <p className='text-sm font-semibold text-foreground tracking-tight'>
                                {(item.price * item.quantity).toLocaleString('vi-VN')} đ
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  <div className='flex items-center justify-between text-sm text-muted-foreground border-t px-3 py-3 md:px-4'>
                    <span>Tạm tính gian hàng</span>
                    <span className='text-foreground'>{groupSubtotal.toLocaleString('vi-VN')}đ</span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Elegant Checkout Bar */}
      <div className="fixed bottom-14 md:bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-t border-border/10 shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
        <div className='container relative py-3'>
          {/* Refined Summary View */}
          <AnimatePresence>
            {isSummaryExpand && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className='absolute bottom-full left-0 right-0 bg-background border border-border/50 rounded-xl shadow-lg p-5 space-y-4 mx-4 mb-3 md:left-auto md:w-96 md:mx-6'
              >
                <div className='flex items-center justify-between'>
                  <h3 className='text-base font-semibold'>Chi tiết thanh toán</h3>
                  <button type='button' aria-label='Đóng chi tiết' onClick={() => setIsSummaryExpand(false)} className='p-2 bg-muted rounded-full hover:bg-muted/80 transition-colors'>
                    <X className='h-4 w-4 text-muted-foreground' />
                  </button>
                </div>
                <div className='space-y-4 md:space-y-5'>
                  <div className='flex justify-between items-center px-1'>
                    <span className='text-muted-foreground font-medium text-xs md:text-sm'>Tiền hàng ({selectedQty} sản phẩm)</span>
                    <span className='font-semibold text-sm md:text-base'>{selectedSubtotal.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className='flex justify-between items-center px-1'>
                    <div className='space-y-0.5'>
                      <span className='text-muted-foreground font-medium text-xs md:text-sm block'>
                        Phí vận chuyển
                      </span>
                      <span className='text-xs text-muted-foreground'>
                        {selectedGroups.length} kiện từ {selectedGroups.length} nhà vườn
                      </span>
                    </div>
                    <span className='font-semibold text-primary text-sm md:text-base'>+ {selectedShippingFee.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div className='h-px bg-dashed-border bg-border/40 my-1' />
                  <div className='flex justify-between items-center px-1'>
                    <div className='space-y-0.5'>
                      <span className='text-sm font-semibold'>Tổng thanh toán</span>
                      <p className='text-xs text-muted-foreground'>Đã bao gồm thuế và phí dịch vụ</p>
                    </div>
                    <span className='text-xl font-bold text-primary'>
                      {selectedTotal.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>

                {selectedGroups.length > 1 && (
                  <div className='bg-primary/[0.02] p-4 rounded-2xl border border-primary/10 flex gap-3 items-center'>
                    <Info className='h-4 w-4 text-primary shrink-0' />
                    <p className='text-xs text-primary/80 font-medium leading-relaxed'>
                      Đơn hàng được gửi trực tiếp từ <span className='font-semibold'>{selectedGroups.length} nhà vườn</span> để đảm bảo độ tươi ngon nhất.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-3 md:gap-8'>
              <button
                type="button"
                role="checkbox"
                aria-checked={isAllSelected ? true : !isNoneSelected ? "mixed" : false}
                onClick={handleToggleAll}
                className='flex min-h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-[5px] border transition-colors",
                    isNoneSelected ? "border-muted-foreground/50 bg-background" : "border-primary bg-primary"
                  )}
                >
                  {isAllSelected && <Check className='h-3.5 w-3.5 text-white stroke-[3px]' />}
                  {!isAllSelected && !isNoneSelected && <Minus className='h-3 w-3 text-white stroke-[3px]' />}
                </span>
                Tất cả
              </button>

              {!isNoneSelected && (
                <button
                  onClick={() => removeItems(selectedProductIds)}
                  className='flex min-h-10 cursor-pointer items-center text-sm font-medium text-destructive'
                >
                  Xóa <span className='hidden sm:inline ml-1'>({selectedItems.length})</span>
                </button>
              )}
            </div>

            <div className='flex items-center gap-3 md:gap-6 ml-auto'>
              <button
                type='button'
                aria-expanded={isSummaryExpand}
                className='flex cursor-pointer flex-col items-end leading-tight'
                onClick={() => setIsSummaryExpand(!isSummaryExpand)}
              >
                <div className='flex items-center gap-1 text-muted-foreground'>
                  <span className='text-xs font-semibold'>Chi tiết</span>
                  <ChevronUp className={cn('h-3 md:h-3.5 w-3 md:w-3.5 text-primary transition-transform duration-500', isSummaryExpand ? 'rotate-180' : 'rotate-0')} />
                </div>
                <div className='flex items-baseline gap-0.5'>
                  <span className='text-xl font-bold text-primary'>
                    {selectedTotal.toLocaleString('vi-VN')}
                  </span>
                  <span className='text-sm font-bold text-primary'>đ</span>
                </div>
              </button>

              <Button
                size='lg'
                className='h-10 px-4 md:px-10'
                disabled={isNoneSelected}
                onClick={handleCheckout}
              >
                Thanh toán
              </Button>
            </div>
          </div>
        </div>
      </div>
    </ConsumerLayout>
  );
}
