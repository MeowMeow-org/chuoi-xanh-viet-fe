'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import ConsumerLayout from '@/components/layout/ConsumerLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FancySelect } from '@/components/ui/fancy-select';
import { Input } from '@/components/ui/input';
import {
  ShieldCheck,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchField } from '@/components/shared/SearchField';
import { Pagination } from '@/components/shared/Pagination';
import { ListSkeleton, ProductGridSkeleton } from '@/components/shared/Skeletons';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductRatingBadge } from '@/components/product/product-rating-badge';
import { useUrlText } from '@/hooks/useUrlText';
import { shopService } from '@/services/shop/shopService';
import type { PublicProductSort } from '@/services/shop';
import {
  MarketplaceLocationFilters,
  type MarketplaceLocationValue,
} from '@/components/marketplace/MarketplaceLocationFilters';

const formatPrice = (price: number | string) => {
  const num = typeof price === 'string' ? Number(price) : price;
  return Number.isFinite(num) ? num.toLocaleString('vi-VN') : '0';
};

const formatStock = (stock: number | string | null) => {
  if (stock === null) return 0;
  const num = typeof stock === 'string' ? Number(stock) : stock;
  return Number.isFinite(num) ? num : 0;
};

/** Nhập dạng 25000 hoặc 25.000 — trả về số hoặc undefined */
function parseVnPriceInput(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const normalized = t.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Số nguyên dương trên URL; giá trị lạ thì coi như không có. */
function parsePositiveInt(s: string | null): number | undefined {
  return s && /^[1-9]\d{0,8}$/.test(s) ? Number(s) : undefined;
}

const VIEWS = [
  { value: 'products', label: 'Sản phẩm' },
  { value: 'shops', label: 'Gian hàng' },
] as const;

const SORT_OPTIONS: { value: PublicProductSort; label: string }[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
];

export default function MarketplacePage() {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Từ khóa, tab, bộ lọc, sắp xếp và trang đều nằm trên URL để F5 / Back / chia sẻ link giữ đúng
  const page = parsePositiveInt(searchParams.get('page')) ?? 1;
  const view = searchParams.get('tab') === 'shops' ? 'shops' : 'products';
  const sort =
    SORT_OPTIONS.find((o) => o.value === searchParams.get('sort'))?.value ??
    'newest';
  const keyword = searchParams.get('q')?.trim() ?? '';
  const minPrice = searchParams.get('min') ?? '';
  const maxPrice = searchParams.get('max') ?? '';
  const provinceCode = parsePositiveInt(searchParams.get('province'));
  const districtCode = parsePositiveInt(searchParams.get('district'));
  const wardCode = parsePositiveInt(searchParams.get('ward'));

  /**
   * Ghi vào URL; undefined hoặc rỗng thì bỏ tham số. Đổi gì khác trang thì về trang 1.
   * Tab và số trang tạo bước Back; gõ tìm và lọc thì không, để Back khỏi lùi từng chữ.
   */
  const updateUrl = useCallback(
    (
      changes: Record<string, string | number | undefined>,
      mode: 'push' | 'replace' = 'replace',
    ) => {
      const params = new URLSearchParams(window.location.search);
      const before = params.toString();
      if (!('page' in changes)) params.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === '') params.delete(key);
        else params.set(key, String(value));
      }
      const qs = params.toString();
      if (qs === before) return;
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (mode === 'push') window.history.pushState(null, '', url);
      else window.history.replaceState(null, '', url);
    },
    [pathname],
  );

  const commitText = useCallback(
    (key: string, value: string) => updateUrl({ [key]: value }),
    [updateUrl],
  );
  const [search, setSearch] = useUrlText('q', keyword, commitText);
  const [minPriceStr, setMinPriceStr] = useUrlText('min', minPrice, commitText);
  const [maxPriceStr, setMaxPriceStr] = useUrlText('max', maxPrice, commitText);

  const LIMIT = 12;

  const productsQuery = useQuery({
    queryKey: [
      'public-products',
      keyword,
      provinceCode,
      districtCode,
      wardCode,
      sort,
      minPrice,
      maxPrice,
      page,
    ],
    queryFn: () =>
      shopService.getPublicProducts({
        page,
        limit: LIMIT,
        searchTerm: keyword || undefined,
        provinceCode,
        districtCode,
        wardCode,
        sort,
        minPrice: parseVnPriceInput(minPrice),
        maxPrice: parseVnPriceInput(maxPrice),
      }),
    placeholderData: keepPreviousData,
  });

  const shopsQuery = useQuery({
    queryKey: [
      'public-shops',
      keyword,
      provinceCode,
      districtCode,
      wardCode,
      page,
    ],
    queryFn: () =>
      shopService.getShops({
        page,
        limit: LIMIT,
        searchTerm: keyword || undefined,
        provinceCode,
        districtCode,
        wardCode,
      }),
    placeholderData: keepPreviousData,
  });

  const products = productsQuery.data?.items ?? [];
  const shops = shopsQuery.data?.items ?? [];
  const isLoading =
    view === 'products' ? productsQuery.isLoading : shopsQuery.isLoading;
  const isStale =
    view === 'products'
      ? productsQuery.isPlaceholderData
      : shopsQuery.isPlaceholderData;

  const hasFilter =
    provinceCode != null || minPriceStr !== '' || maxPriceStr !== '';

  const goToPage = (p: number) => {
    updateUrl({ page: p > 1 ? p : undefined }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLocationChange = (location: MarketplaceLocationValue) =>
    updateUrl({
      province: location.provinceCode,
      district: location.districtCode,
      ward: location.wardCode,
    });

  const resetFilters = () => {
    setMinPriceStr('');
    setMaxPriceStr('');
    updateUrl({
      province: undefined,
      district: undefined,
      ward: undefined,
      min: undefined,
      max: undefined,
      sort: undefined,
    });
  };

  return (
    <ConsumerLayout>
      <div className='container space-y-4 py-6 pb-20 md:pb-8'>
        <div className='grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-center'>
          <PageHeader
            title='Chợ nông sản'
            description='Sản phẩm bán trực tiếp từ nông hộ và hợp tác xã'
          />
          <SearchField
            label='Tìm sản phẩm, gian hàng'
            value={search}
            onChange={setSearch}
          />
        </div>

        {/* Xem gì (bên trái) và xếp thế nào (bên phải) chung một hàng */}
        <div className='flex items-end justify-between gap-3 border-b'>
          <div className='flex shrink-0 gap-5' role='group' aria-label='Xem theo'>
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type='button'
                aria-pressed={view === value}
                className={cn(
                  '-mb-px min-h-12 whitespace-nowrap border-b-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  view === value
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
                )}
                onClick={() => {
                  if (value === view) return;
                  updateUrl(
                    { tab: value === 'shops' ? 'shops' : undefined },
                    'push',
                  );
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Vẫn giữ chỗ ở tab Gian hàng để hàng này không đổi chiều cao */}
          <div
            className={cn(
              'flex min-w-0 items-center gap-2 pb-1.5',
              view !== 'products' && 'invisible',
            )}
          >
            <span className='hidden text-sm text-muted-foreground sm:inline'>
              Sắp xếp
            </span>
            <FancySelect
              ariaLabel='Sắp xếp sản phẩm'
              value={sort}
              options={SORT_OPTIONS}
              onChange={(v) =>
                updateUrl({ sort: v === 'newest' ? undefined : v })
              }
              wrapperClassName='w-32 min-[360px]:w-40'
              className='h-9 min-h-9 bg-white font-medium'
              listClassName='z-40 max-[359px]:left-auto max-[359px]:w-40'
            />
          </div>
        </div>

        {/* Two-column layout */}
        <div className='flex flex-col gap-4 md:flex-row md:items-start md:gap-6'>
          {/* Filter sidebar */}
          <aside className='md:w-60 md:shrink-0'>
            {/* Mobile toggle */}
            <button
              type='button'
              className='flex w-full items-center justify-between min-h-11 rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold md:hidden'
              aria-expanded={mobileFilterOpen}
              onClick={() => setMobileFilterOpen((o) => !o)}
            >
              <span className='flex items-center gap-2'>
                <SlidersHorizontal className='h-4 w-4' />
                Bộ lọc
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  mobileFilterOpen && 'rotate-180',
                )}
              />
            </button>

            {/* Filter panel */}
            <div
              className={cn(
                'rounded-xl border border-border bg-white md:sticky md:top-20',
                mobileFilterOpen ? 'mt-2 block md:mt-0' : 'hidden md:block',
              )}
            >
              {/* Mobile đã có nút "Bộ lọc" phía trên → chỉ giữ hàng này khi cần nút Đặt lại */}
              <div
                className={cn(
                  'items-center justify-end border-b border-border px-4 py-2 md:flex md:justify-between',
                  hasFilter ? 'flex' : 'hidden',
                )}
              >
                <p className='hidden min-h-9 items-center gap-2 text-sm font-semibold md:flex'>
                  <SlidersHorizontal className='h-4 w-4' />
                  Bộ lọc
                </p>
                {hasFilter && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    className='text-muted-foreground'
                    onClick={resetFilters}
                  >
                    Đặt lại
                  </Button>
                )}
              </div>
              <div className='divide-y divide-border px-4'>
                <MarketplaceLocationFilters
                  value={{ provinceCode, districtCode, wardCode }}
                  onChange={handleLocationChange}
                />

                {view === 'products' && (
                  <div className='py-3'>
                    <p className='mb-2 text-sm font-semibold text-foreground'>
                      Khoảng giá (đồng)
                    </p>
                    <div className='flex items-center gap-2'>
                      <Input
                        id='mp-min'
                        inputMode='numeric'
                        placeholder='Từ'
                        aria-label='Giá từ'
                        value={minPriceStr}
                        onChange={(e) => setMinPriceStr(e.target.value)}
                        className='my-0 h-9 rounded-lg px-3 py-2 text-sm'
                      />
                      <span className='shrink-0 text-muted-foreground'>—</span>
                      <Input
                        id='mp-max'
                        inputMode='numeric'
                        placeholder='Đến'
                        aria-label='Giá đến'
                        value={maxPriceStr}
                        onChange={(e) => setMaxPriceStr(e.target.value)}
                        className='my-0 h-9 rounded-lg px-3 py-2 text-sm'
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div
            key={view}
            className='min-h-[70vh] min-w-0 flex-1 space-y-4 animate-in fade-in-0 duration-200 motion-reduce:animate-none'
          >
            {/* Products */}
            {view === 'products' && (
              <>
                {isLoading ? (
                  <ProductGridSkeleton />
                ) : productsQuery.isError ? (
                  <ErrorState
                    message='Không tải được danh sách sản phẩm.'
                    onRetry={() => void productsQuery.refetch()}
                  />
                ) : products.length === 0 ? (
                  <div className='rounded-xl border border-dashed border-border bg-white px-4 py-12 text-center text-sm text-muted-foreground'>
                    <p>Không có sản phẩm phù hợp với tìm kiếm hoặc bộ lọc.</p>
                    <Button
                      variant='outline'
                      size='lg'
                      className='mt-3'
                      onClick={() => {
                        setSearch('');
                        updateUrl({ q: undefined });
                        resetFilters();
                      }}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                ) : (
                  <>
                    <div
                      className={cn(
                        'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4',
                        'transition-opacity duration-200',
                        isStale && 'opacity-60',
                      )}
                    >
                      {products.map((product) => {
                        const stock = formatStock(product.stockQty);
                        const outOfStock = stock <= 0;
                        return (
                          <Link
                            key={product.id}
                            href={`/product/${product.id}`}
                          >
                            <Card className='h-full overflow-hidden transition-colors hover:border-primary/40'>
                              <div className='relative flex aspect-4/3 items-center justify-center overflow-hidden bg-muted/50'>
                                <ProductImage
                                  src={product.imageUrl}
                                  alt={product.name}
                                />
                                {typeof product.rankScore === 'number' &&
                                  product.rankScore >= 0.55 && (
                                    <div className='absolute left-2 top-2'>
                                      <Badge
                                        variant='secondary'
                                        className='border-amber-200 bg-amber-50 text-amber-800'
                                      >
                                        Nổi bật
                                      </Badge>
                                    </div>
                                  )}
                                {outOfStock && (
                                  <div className='absolute inset-0 flex items-center justify-center bg-background/70'>
                                    <span className='font-semibold text-foreground'>
                                      Hết hàng
                                    </span>
                                  </div>
                                )}
                              </div>
                              <CardContent className='space-y-1 p-3'>
                                <p className='line-clamp-2 text-sm font-medium leading-snug'>
                                  {product.name}
                                </p>
                                <p className='tabular-nums'>
                                  <span className='text-base font-bold text-[hsl(142,71%,28%)]'>
                                    {formatPrice(product.price)}đ
                                  </span>
                                  <span className='text-xs text-muted-foreground'>
                                    /{product.unit ?? 'đơn vị'}
                                  </span>
                                </p>
                                {Boolean(product.reviewCount) && (
                                  <ProductRatingBadge
                                    averageRating={product.averageRating}
                                    reviewCount={product.reviewCount}
                                    size='sm'
                                  />
                                )}
                                <p className='flex items-center gap-1 pt-1 text-xs text-foreground/80'>
                                  <span className='truncate'>{product.shop?.name}</span>
                                  {product.shop?.isVerified && (
                                    <ShieldCheck
                                      className='h-3.5 w-3.5 shrink-0 text-[hsl(142,71%,32%)]'
                                      role='img'
                                      aria-label='Gian hàng đã xác minh'
                                    />
                                  )}
                                </p>
                                {product.shop?.farm?.province && (
                                  <p className='truncate text-xs text-muted-foreground'>
                                    {[product.shop.farm.district, product.shop.farm.province]
                                      .filter(Boolean)
                                      .join(', ')}
                                  </p>
                                )}
                              </CardContent>
                            </Card>
                          </Link>
                        );
                      })}
                    </div>
                    {productsQuery.data && (
                      <Pagination
                        meta={productsQuery.data.meta}
                        onPageChange={goToPage}
                        className='pt-2'
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* Shops */}
            {view === 'shops' && (
              <>
                {isLoading ? (
                  <ListSkeleton avatar label='Đang tải gian hàng' />
                ) : shopsQuery.isError ? (
                  <ErrorState
                    message='Không tải được danh sách gian hàng.'
                    onRetry={() => void shopsQuery.refetch()}
                  />
                ) : shops.length === 0 ? (
                  <div className='rounded-xl border border-dashed border-border bg-white px-4 py-12 text-center text-sm text-muted-foreground'>
                    <p>Không có gian hàng phù hợp với tìm kiếm hoặc bộ lọc.</p>
                    <Button
                      variant='outline'
                      size='lg'
                      className='mt-3'
                      onClick={() => {
                        setSearch('');
                        updateUrl({ q: undefined });
                        resetFilters();
                      }}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                ) : (
                  <div className={cn('space-y-3 transition-opacity duration-200', isStale && 'opacity-60')}>
                    {shops.map((shop) => {
                      const certs = Array.isArray(shop.certifications)
                        ? (shop.certifications as string[])
                        : [];
                      return (
                        <Link
                          key={shop.id}
                          href={`/shop/${shop.id}`}
                        >
                          <Card className='mb-3 transition-colors hover:border-primary/40'>
                            <CardContent className='flex items-start gap-4 p-4'>
                              <div className='relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10'>
                                <ProductImage
                                  src={shop.avatar_url}
                                  alt={shop.name}
                                  iconClassName='h-7 w-7 text-primary'
                                />
                              </div>
                              <div className='min-w-0 flex-1 space-y-1'>
                                <p className='text-base font-semibold'>{shop.name}</p>
                                <ProductRatingBadge
                                  averageRating={shop.average_rating}
                                  reviewCount={shop.review_count}
                                  size='sm'
                                  className='block'
                                />
                                {shop.farms?.province && (
                                  <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                                    <MapPin className='h-3 w-3' />
                                    {shop.farms.ward
                                      ? `${shop.farms.ward}, `
                                      : ''}
                                    {shop.farms.district
                                      ? `${shop.farms.district}, `
                                      : ''}
                                    {shop.farms.province}
                                  </div>
                                )}
                                {shop.description && (
                                  <p className='line-clamp-2 min-w-0 w-full wrap-break-word text-xs text-muted-foreground'>
                                    {shop.description}
                                  </p>
                                )}
                                <div className='flex flex-wrap items-center gap-2'>
                                  {shop.is_verified && (
                                    <Badge
                                      variant='secondary'
                                      className='gap-1'
                                    >
                                      <ShieldCheck className='h-3 w-3' />
                                      Đã xác minh
                                    </Badge>
                                  )}
                                  {certs.map((c) => (
                                    <Badge
                                      key={c}
                                      variant='secondary'
                                      
                                    >
                                      {c}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      );
                    })}
                    {shopsQuery.data && (
                      <Pagination
                        meta={shopsQuery.data.meta}
                        onPageChange={goToPage}
                        className='pt-2'
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ConsumerLayout>
  );
}
