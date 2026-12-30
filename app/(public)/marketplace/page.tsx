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
  ArrowUpDown,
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

/** Nút chọn: cùng kiểu với bộ lọc diễn đàn (viền + nền xanh nhạt khi đang chọn). */
const chipClass = (active: boolean) =>
  active
    ? 'border-primary bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
    : 'bg-white';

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
        <PageHeader
          title='Chợ nông sản'
          description='Sản phẩm bán trực tiếp từ nông hộ và hợp tác xã'
        />

        <div className='flex flex-col gap-3 md:flex-row md:items-center'>
          <div className='relative flex-1'>
            <Search
              className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground'
              aria-hidden
            />
            <Input
              type='search'
              aria-label='Tìm sản phẩm, gian hàng'
              placeholder='Tìm sản phẩm, gian hàng...'
              className='my-0 h-11 rounded-lg bg-white pl-10'
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className='flex gap-2' role='group' aria-label='Xem theo'>
            {(
              [
                { value: 'products', label: 'Sản phẩm' },
                { value: 'shops', label: 'Gian hàng' },
              ] as const
            ).map(({ value, label }) => (
              <Button
                key={value}
                variant='outline'
                aria-pressed={view === value}
                className={cn('h-11 flex-1 px-4 md:flex-none', chipClass(view === value))}
                onClick={() => {
                  setView(value);
                  setPage(1);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Two-column layout */}
        <div className='flex flex-col gap-4 md:flex-row md:items-start md:gap-5'>
          {/* Filter sidebar */}
          <aside className='md:w-55 md:shrink-0'>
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
                'rounded-xl border border-border bg-white shadow-sm md:sticky md:top-20',
                mobileFilterOpen ? 'mt-2 block md:mt-0' : 'hidden md:block',
              )}
            >
              <div className='flex items-center justify-between border-b border-border px-4 py-3'>
                <div className='flex items-center gap-2 text-sm font-semibold'>
                  <SlidersHorizontal className='h-4 w-4' />
                  Bộ lọc
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-7 px-2 text-xs text-muted-foreground'
                  onClick={resetFilters}
                >
                  Đặt lại
                </Button>
              </div>

              <div className='divide-y divide-border px-4'>
                <MarketplaceLocationFilters
                  key={locationFilterKey}
                  onChange={handleLocationChange}
                />

                {view === 'products' && (
                  <div className='py-3'>
                    <p className='mb-2.5 text-sm font-medium text-foreground'>
                      Khoảng giá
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
                    <p className='mt-1.5 text-xs text-muted-foreground'>
                      Đơn vị: đồng (đ)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className='min-w-0 flex-1 space-y-4'>
            {/* Sort tabs + mini pagination */}
            {view === 'products' && (
              <div className='flex flex-wrap items-center gap-2'>
                <span className='flex shrink-0 items-center gap-1 text-sm text-muted-foreground'>
                  <ArrowUpDown className='h-3.5 w-3.5' />
                  Sắp xếp theo
                </span>
                {(
                  [
                    { value: 'newest', label: 'Mới nhất' },
                    { value: 'price_asc', label: 'Giá tăng dần' },
                    { value: 'price_desc', label: 'Giá giảm dần' },
                  ] as const
                ).map(({ value, label }) => (
                  <Button
                    key={value}
                    variant='outline'
                    aria-pressed={sort === value}
                    onClick={() => {
                      setSort(value as PublicProductSort);
                      setPage(1);
                    }}
                    className={cn('h-9 px-3 text-sm', chipClass(sort === value))}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}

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
                              <div className='relative flex aspect-square items-center justify-center overflow-hidden bg-muted/50'>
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
                              <CardContent className='space-y-1.5 p-3'>
                                <p className='line-clamp-1 text-sm font-semibold'>
                                  {product.name}
                                </p>
                                <p className='line-clamp-1 text-xs text-muted-foreground'>
                                  {product.shop?.name}
                                </p>
                                <ProductRatingBadge
                                  averageRating={product.averageRating}
                                  reviewCount={product.reviewCount}
                                  size='sm'
                                  className='block'
                                />
                                {product.shop?.farm?.province && (
                                  <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                                    <MapPin className='h-3 w-3 shrink-0' aria-hidden />
                                    <span className='truncate'>
                                      {[product.shop.farm.district, product.shop.farm.province]
                                        .filter(Boolean)
                                        .join(', ')}
                                    </span>
                                  </div>
                                )}
                                <p className='text-sm font-bold text-primary'>
                                  {formatPrice(product.price)}đ/
                                  {product.unit ?? 'đơn vị'}
                                </p>
                                {product.shop?.isVerified && (
                                  <Badge
                                    variant='secondary'
                                    className='gap-1'
                                  >
                                    <ShieldCheck className='h-3 w-3' /> Đã xác minh
                                  </Badge>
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
