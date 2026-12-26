import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { storeApi } from '../api/client';
import { useBagStore } from '../store/bagStore';
import { formatPrice } from '../components/ProductCard';
import type { DeskSetup } from '../types/commerce';

export function SetupsPage() {
  const addBundle = useBagStore((s) => s.addBundle);
  const { data: setups = [], isLoading } = useQuery({
    queryKey: ['store-setups'],
    queryFn: () => storeApi.getDeskSetups(),
  });

  const handleBundle = (setup: DeskSetup) => {
    const items = setup.products
      .filter((p) => p.stock > 0)
      .map((p) => ({
        productId: p.id,
        name: p.name,
        subtitle: p.keySpec || p.subtitle,
        imageUrl: p.imageUrl,
        unitPrice: p.currentPrice,
        quantity: 1,
        maxStock: p.stock,
        variantId: p.variants?.[0]?.id,
        variantName: p.variants?.[0]?.name,
      }));
    if (!items.length) return;
    addBundle(items);
    toast.success(`已将「${setup.title}」的 ${items.length} 件器物加入购物袋`);
  };

  return (
    <div className="editorial-container py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-brand">EDITORIAL DESK SETUPS</p>
        <h1 className="mt-3 font-serif text-3xl font-normal text-ink md:text-4xl">桌搭灵感与空间组合</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          每一张工作台都是专注力的物理延伸。以下三组真实桌面搭配方案，涵盖日光建筑感、暗调声学与轻办公场景，支持单品选购或一键整套加入购物袋。
        </p>
      </div>

      {isLoading ? (
        <div className="mt-12 space-y-16">
          {[1, 2].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-lg bg-surface" />
          ))}
        </div>
      ) : (
        <div className="mt-14 space-y-24">
          {setups.map((setup, index) => {
            const reversed = index % 2 === 1;
            return (
              <article
                id={setup.slug}
                key={setup.id}
                className="grid grid-cols-1 gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:items-start"
              >
                <div className={`lg:col-span-7 ${reversed ? 'lg:order-2' : ''}`}>
                  <div className="overflow-hidden rounded-lg bg-surface">
                    <img
                      src={setup.coverImage}
                      alt={setup.title}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                </div>

                <div className={`lg:col-span-5 ${reversed ? 'lg:order-1' : ''}`}>
                  <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
                    {setup.tag}
                  </span>
                  <h2 className="mt-2 font-serif text-2xl font-normal text-ink md:text-3xl">{setup.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink/85">{setup.subtitle}</p>
                  <p className="mt-3 text-xs leading-relaxed text-muted">{setup.curatorNote}</p>

                  <div className="mt-6 divide-y divide-line rounded-md border border-line bg-canvas">
                    {setup.products.map((item) => (
                      <Link
                        key={item.id}
                        to={`/products/${item.id}`}
                        className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface/60"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-sm bg-surface object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                          <p className="truncate text-xs text-muted">{item.keySpec}</p>
                        </div>
                        <span className="text-xs font-medium tabular-nums text-ink">
                          {formatPrice(item.currentPrice)}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted" />
                      </Link>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-md border border-line bg-surface/60 px-4 py-3.5">
                    <div>
                      <p className="text-[11px] text-muted">组合总价（{setup.products.length} 件）</p>
                      <p className="text-base font-medium tabular-nums text-ink">
                        {formatPrice(setup.bundlePrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBundle(setup)}
                      className="inline-flex h-10 items-center gap-2 rounded-sm bg-brand px-4 text-xs font-medium text-canvas hover:bg-brand-hover"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>整套加入购物袋</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
