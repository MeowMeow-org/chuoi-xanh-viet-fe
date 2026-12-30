'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import ConsumerLayout from '@/components/layout/ConsumerLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ShieldCheck,
  MapPin,
  Search,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { ListSkeleton, ProductGridSkeleton } from '@/components/shared/Skeletons';
import { ProductImage } from '@/components/product/ProductImage';
import { ProductRatingBadge } from '@/components/product/product-rating-badge';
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
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [location, setLocation] = useState<MarketplaceLocationValue>({});
  const [locationFilterKey, setLocationFilterKey] = useState(0);
  const [minPriceStr, setMinPriceStr] = useState('');
  const [maxPriceStr, setMaxPriceStr] = useState('');
  const [debouncedMinPrice, setDebouncedMinPrice] = useState('');
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState('');
  const [sort, setSort] = useState<PublicProductSort>('newest');
  const [view, setView] = useState<'products' | 'shops'>('products');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const setPage = useCallback(
    (p: number) => {
      const params = new URLSearchParams(window.location.search);
      if (p <= 1) {
        params.delete('page');
      } else {
        params.set('page', String(p));
      }
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedMinPrice(minPriceStr.trim()), 400);
    return () => clearTimeout(t);
  }, [minPriceStr]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedMaxPrice(maxPriceStr.trim()), 400);
    return () => clearTimeout(t);
  }, [maxPriceStr]);

  const LIMIT = 20;

  const productsQuery = useQuery({
    queryKey: [
      'public-products',
      debouncedSearch,
      location.provinceCode,
      location.districtCode,
      location.wardCode,
      sort,
      debouncedMinPrice,
      debouncedMaxPrice,
      page,
    ],
    queryFn: () =>
      shopService.getPublicProducts({
        page,
        limit: LIMIT,
        searchTerm: debouncedSearch || undefined,
        provinceCode: location.provinceCode,
        districtCode: location.districtCode,
        wardCode: location.wardCode,
        sort,
        minPrice: parseVnPriceInput(debouncedMinPrice),
        maxPrice: parseVnPriceInput(debouncedMaxPrice),
      }),
    enabled: view === 'products',
  });

  const shopsQuery = useQuery({
    queryKey: [
      'public-shops',
      debouncedSearch,
      location.provinceCode,
      location.districtCode,
      location.wardCode,
      page,
    ],
    queryFn: () =>
      shopService.getShops({
        page,
        limit: LIMIT,
        searchTerm: debouncedSearch || undefined,
        provinceCode: location.provinceCode,
        districtCode: location.districtCode,
        wardCode: location.wardCode,
      }),
    enabled: view === 'shops',
  });

  const products = productsQuery.data?.items ?? [];
  const shops = shopsQuery.data?.items ?? [];
  const isLoading =
    view === 'products' ? productsQuery.isLoading : shopsQuery.isLoading;
  const isFetching =
    view === 'products' ? productsQuery.isFetching : shopsQuery.isFetching;

  const total =
    view === 'products'
      ? productsQuery.data?.meta.total
      : shopsQuery.data?.meta.total;
  const hasFilter =
    location.provinceCode != null || minPriceStr !== '' || maxPriceStr !== '';

  const goToPage = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const locationRef = useRef<MarketplaceLocationValue>({});
  const handleLocationChange = useCallback(
    (val: MarketplaceLocationValue) => {
      const prev = locationRef.current;
      const changed =
        prev.provinceCode !== val.provinceCode ||
        prev.districtCode !== val.districtCode ||
        prev.wardCode !== val.wardCode;
      locationRef.current = val;
      setLocation(val);
      if (changed) setPage(1);
    },
    [setPage],
  );

  const resetFilters = () => {
    setLocationFilterKey((k) => k + 1);
    setLocation({});
    setMinPriceStr('');
    setMaxPriceStr('');
    setSort('newest');
    setPage(1);
  };

  return (
    <ConsumerLayout>
      <div className='container space-y-4 py-6 pb-20 md:pb-8'>
        <div className='grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-center'>
          <PageHeader
            title='Chợ nông sản'
            description='Sản phẩm bán trực tiếp từ nông hộ và hợp tác xã'
          />
          <div className='relative'>
            <Search
              className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground'
              aria-hidden
            />
            <Input
              type='search'
              aria-label='Tìm sản phẩm, gian hàng'
              placeholder='Tìm sản phẩm, gian hàng'
              className='my-0 h-11 rounded-lg bg-white pl-10 pr-3 md:text-base'
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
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
                  '-mb-px min-h-11 whitespace-nowrap border-b-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  view === value
                    ? 'border-primary font-semibold text-foreground'
                    : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
                )}
                onClick={() => {
                  setView(value);
                  setPage(1);
                }}
              >
                {label}
                {view === value && total !== undefined && (
                  <span className='ml-1.5 font-normal tabular-nums text-muted-foreground'>
                    {total}
                  </span>
                )}
              </button>
            ))}
          </div>
          {view === 'products' && (
            <label className='relative flex min-w-0 items-center text-sm'>
              <span className='hidden text-muted-foreground sm:inline'>
                Sắp xếp
              </span>
              <select
                aria-label='Sắp xếp sản phẩm'
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as PublicProductSort);
                  setPage(1);
                }}
                className='min-h-11 min-w-0 cursor-pointer appearance-none text-ellipsis rounded-md bg-transparent pl-2 pr-6 text-right font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className='pointer-events-none absolute right-0 h-4 w-4 text-muted-foreground'
                aria-hidden
              />
            </label>
          )}
        </div>

        {/* Two-column layout */}
        <div className='flex flex-col gap-4 md:flex-row md:items-start md:gap-8'>
          {/* Filter sidebar */}
          <aside className='md:w-48 md:shrink-0'>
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
                'rounded-xl border border-border bg-white px-4 md:sticky md:top-20 md:rounded-none md:border-0 md:bg-transparent md:px-0',
                mobileFilterOpen ? 'mt-2 block md:mt-0' : 'hidden md:block',
              )}
            >
              <div className='divide-y divide-border md:-mt-3'>
                <MarketplaceLocationFilters
                  key={locationFilterKey}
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
                        onChange={(e) => {
                          setMinPriceStr(e.target.value);
                          setPage(1);
                        }}
                        className='my-0 h-9 rounded-lg px-3 py-2 text-sm'
                      />
                      <span className='shrink-0 text-muted-foreground'>—</span>
                      <Input
                        id='mp-max'
                        inputMode='numeric'
                        placeholder='Đến'
                        aria-label='Giá đến'
                        value={maxPriceStr}
                        onChange={(e) => {
                          setMaxPriceStr(e.target.value);
                          setPage(1);
                        }}
                        className='my-0 h-9 rounded-lg px-3 py-2 text-sm'
                      />
                    </div>
                  </div>
                )}
                {hasFilter && (
                  <div className='py-3'>
                    <Button
                      type='button'
                      variant='outline'
                      size='lg'
                      className='w-full bg-white'
                      onClick={resetFilters}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className='min-w-0 flex-1 space-y-4'>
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
                        isFetching && 'opacity-50',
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
                        resetFilters();
                      }}
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                ) : (
                  <div className={cn('space-y-3', isFetching && 'opacity-50')}>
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
