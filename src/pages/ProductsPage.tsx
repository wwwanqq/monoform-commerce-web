import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { storeApi } from '../api/client';
import { ProductCard } from '../components/ProductCard';

const PRICE_RANGES = [
  { key: 'all', label: '全部价格', min: undefined, max: undefined },
  { key: 'under-500', label: '¥500 以下', min: undefined, max: 500 },
  { key: '500-1000', label: '¥500 – ¥1,000', min: 500, max: 1000 },
  { key: '1000-2000', label: '¥1,000 – ¥2,000', min: 1000, max: 2000 },
  { key: 'over-2000', label: '¥2,000 以上', min: 2000, max: undefined },
];

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const keyword = searchParams.get('keyword') || '';
  const category = searchParams.get('category') || 'all';
  const brand = searchParams.get('brand') || '';
  const switchType = searchParams.get('switchType') || '';
  const connectivity = searchParams.get('connectivity') || '';
  const colorway = searchParams.get('colorway') || '';
  const priceKey = searchParams.get('price') || 'all';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const onlyNew = searchParams.get('onlyNew') === 'true';
  const onlySeckill = searchParams.get('onlySeckill') === 'true';
  const sort = searchParams.get('sort') || 'default';

  const priceBounds = useMemo(
    () => PRICE_RANGES.find((p) => p.key === priceKey) || PRICE_RANGES[0],
    [priceKey]
  );

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => setSearchParams({}, { replace: true });

  const { data: facets } = useQuery({
    queryKey: ['store-filters'],
    queryFn: () => storeApi.getFilterFacets(),
    staleTime: 60_000,
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: [
      'store-catalog',
      keyword,
      category,
      brand,
      switchType,
      connectivity,
      colorway,
      priceKey,
      inStockOnly,
      onlyNew,
      onlySeckill,
      sort,
    ],
    queryFn: () =>
      storeApi.getCatalog({
        keyword: keyword || undefined,
        category: category !== 'all' ? category : undefined,
        brand: brand || undefined,
        switchType: switchType || undefined,
        connectivity: connectivity || undefined,
        colorway: colorway || undefined,
        minPrice: priceBounds.min,
        maxPrice: priceBounds.max,
        inStockOnly: inStockOnly || undefined,
        onlyNew: onlyNew || undefined,
        onlySeckill: onlySeckill || undefined,
        sort: sort !== 'default' ? sort : undefined,
      }),
  });

  const activeFilterCount = [
    category !== 'all',
    Boolean(brand),
    Boolean(switchType),
    Boolean(connectivity),
    Boolean(colorway),
    priceKey !== 'all',
    inStockOnly,
    onlyNew,
    onlySeckill,
    Boolean(keyword),
  ].filter(Boolean).length;

  const filterSidebarContent = (
    <div className="space-y-7">
      {/* Search input inside filters */}
      <div>
        <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">关键词检索</label>
        <div className="mt-2.5 flex items-center gap-2 rounded-sm border border-line bg-canvas px-3 py-2 focus-within:border-brand">
          <Search className="h-3.5 w-3.5 text-muted" />
          <input
            value={keyword}
            onChange={(e) => updateParam('keyword', e.target.value)}
            placeholder="型号、材质、特性..."
            className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
          />
          {keyword && (
            <button type="button" onClick={() => updateParam('keyword', null)} className="text-muted hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">商品分类</h3>
        <div className="mt-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', null)}
            className={`flex items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs transition-colors ${
              category === 'all' ? 'bg-brand text-canvas font-medium' : 'text-ink hover:bg-surface'
            }`}
          >
            <span>全部品类</span>
          </button>
          {(facets?.categories || []).map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => updateParam('category', c.key)}
              className={`flex items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs transition-colors ${
                category === c.key ? 'bg-brand text-canvas font-medium' : 'text-ink hover:bg-surface'
              }`}
            >
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-line pt-6">
        <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">价格区间</h3>
        <div className="mt-3 flex flex-col gap-1.5">
          {PRICE_RANGES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => updateParam('price', p.key === 'all' ? null : p.key)}
              className={`rounded-sm px-2.5 py-1.5 text-left text-xs transition-colors ${
                priceKey === p.key ? 'bg-surface font-medium text-brand' : 'text-muted hover:text-ink'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      {facets && facets.brands.length > 0 && (
        <div className="border-t border-line pt-6">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">品牌</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facets.brands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => updateParam('brand', brand === b ? null : b)}
                className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  brand === b
                    ? 'border-brand bg-brand text-canvas'
                    : 'border-line bg-canvas text-ink hover:border-ink/40'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Switch Type */}
      {facets && facets.switchTypes.length > 0 && (
        <div className="border-t border-line pt-6">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">轴体类型</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facets.switchTypes.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateParam('switchType', switchType === st ? null : st)}
                className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  switchType === st
                    ? 'border-brand bg-brand text-canvas'
                    : 'border-line bg-canvas text-ink hover:border-ink/40'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Connectivity */}
      {facets && facets.connectivities.length > 0 && (
        <div className="border-t border-line pt-6">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">连接方式</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facets.connectivities.map((conn) => (
              <button
                key={conn}
                type="button"
                onClick={() => updateParam('connectivity', connectivity === conn ? null : conn)}
                className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  connectivity === conn
                    ? 'border-brand bg-brand text-canvas'
                    : 'border-line bg-canvas text-ink hover:border-ink/40'
                }`}
              >
                {conn}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Colorway */}
      {facets && facets.colorways.length > 0 && (
        <div className="border-t border-line pt-6">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">配色</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facets.colorways.map((cw) => (
              <button
                key={cw}
                type="button"
                onClick={() => updateParam('colorway', colorway === cw ? null : cw)}
                className={`rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                  colorway === cw
                    ? 'border-brand bg-brand text-canvas'
                    : 'border-line bg-canvas text-ink hover:border-ink/40'
                }`}
              >
                {cw}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Availability & Special flags */}
      <div className="space-y-2.5 border-t border-line pt-6">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
            className="h-3.5 w-3.5 accent-brand"
          />
          <span>仅显示现货有货</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => updateParam('onlyNew', e.target.checked ? 'true' : null)}
            className="h-3.5 w-3.5 accent-brand"
          />
          <span>仅看本季新品</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink">
          <input
            type="checkbox"
            checked={onlySeckill}
            onChange={(e) => updateParam('onlySeckill', e.target.checked ? 'true' : null)}
            className="h-3.5 w-3.5 accent-brand"
          />
          <span>仅看限量发售</span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full rounded-sm border border-line py-2 text-xs text-muted transition-colors hover:border-ink hover:text-ink"
        >
          重置全部筛选 ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="editorial-container py-12 md:py-16">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">CATALOGUE</p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-ink">
            {category === 'all'
              ? onlyNew
                ? '本季新品'
                : '全部硬件与桌面器物'
              : facets?.categories.find((c) => c.key === category)?.name || '精选器物'}
          </h1>
        </div>

        <div className="flex items-center justify-between gap-4 md:justify-end">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-sm border border-line px-3 py-1.5 text-xs text-ink lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>筛选 {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
          </button>

          <span className="text-xs tabular-nums text-muted">共 {products.length} 件</span>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value === 'default' ? null : e.target.value)}
            aria-label="排序方式"
            className="rounded-sm border border-line bg-canvas px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="default">推荐排序</option>
            <option value="newest">新品优先</option>
            <option value="price_asc">价格从低到高</option>
            <option value="price_desc">价格从高到低</option>
          </select>
        </div>
      </div>

      {/* Main 12-col layout: 3-col sidebar + 9-col product grid */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{filterSidebarContent}</aside>

        <div className="lg:col-span-9">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square rounded-md bg-surface" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-surface" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-surface" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-line bg-surface/40 py-24 text-center">
              <p className="text-sm font-medium text-ink">没有符合当前筛选条件的商品</p>
              <p className="mt-1.5 text-xs text-muted">尝试放宽价格、轴体或配色条件</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 rounded-sm bg-brand px-5 py-2 text-xs font-medium text-canvas hover:bg-brand-hover"
              >
                清除全部筛选
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:gap-x-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-ink/35" onClick={() => setMobileFilterOpen(false)} />
          <div className="fixed bottom-0 left-0 top-0 w-80 max-w-[85vw] overflow-y-auto bg-canvas p-6">
            <div className="mb-6 flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-ink">条件筛选</span>
              <button type="button" onClick={() => setMobileFilterOpen(false)}>
                <X className="h-5 w-5 text-muted" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}
    </div>
  );
}
