import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, ShoppingBag, ShieldCheck, Truck, Sparkles, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { storeApi } from '../api/client';
import { ProductCard, formatPrice } from '../components/ProductCard';
import { useBagStore } from '../store/bagStore';
import { useConciergeStore } from '../store/conciergeStore';
import type { DeskSetup } from '../types/commerce';

export function HomePage() {
  const addBundle = useBagStore((s) => s.addBundle);
  const setConciergeOpen = useConciergeStore((s) => s.setOpen);

  const { data: catalog = [], isLoading: catalogLoading } = useQuery({
    queryKey: ['store-catalog-home'],
    queryFn: () => storeApi.getCatalog(),
  });

  const { data: setups = [] } = useQuery({
    queryKey: ['store-setups'],
    queryFn: () => storeApi.getDeskSetups(),
  });

  const featuredProducts = catalog.filter((p) => p.isFeatured).slice(0, 8);
  const displayProducts = featuredProducts.length >= 4 ? featuredProducts : catalog.slice(0, 8);
  const flagshipDrop = catalog.find((p) => p.isSeckill && p.seckill?.phase === 'ACTIVE' && (p.seckill.liveStock ?? 0) > 0);
  const heroSetup: DeskSetup | undefined = setups[0];

  const handleAddSetupBundle = (setup: DeskSetup) => {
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
    if (items.length === 0) {
      toast.info('该组合内商品暂缺现货');
      return;
    }
    addBundle(items);
    toast.success(`已将「${setup.title}」中的 ${items.length} 件器物加入购物袋`);
  };

  return (
    <div className="bg-canvas">
      {/* 1. Editorial Asymmetric Hero */}
      <section className="border-b border-line">
        <div className="editorial-container py-10 md:py-16 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Copy (5 cols) */}
            <div className="lg:col-span-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-brand">
                MONOFORM · CURATED HARDWARE 2026
              </p>
              <h1 className="mt-5 font-serif text-4xl font-normal leading-[1.15] tracking-[-0.02em] text-ink md:text-5xl lg:text-[52px]">
                为专注而造的
                <br />
                桌面器物与声音。
              </h1>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">
                我们以个人自营的方式，甄选并打磨 CNC 阳极铝键盘、镁合金鼠标、参考级声学耳机与自然材质桌垫。克制冗余装饰，让每一次触碰与敲击回归精确。
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/products"
                  className="inline-flex h-11 items-center gap-2 rounded-sm bg-brand px-6 text-sm font-medium text-canvas transition-colors duration-200 hover:bg-brand-hover"
                >
                  <span>选购精选器物</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/setups"
                  className="inline-flex h-11 items-center gap-2 rounded-sm border border-line bg-canvas px-6 text-sm font-medium text-ink transition-colors duration-200 hover:border-ink"
                >
                  <span>探索桌搭灵感</span>
                </Link>
              </div>

              {/* Quiet flagship note (subtle, non-promotional) */}
              {flagshipDrop && (
                <Link
                  to={`/products/${flagshipDrop.id}`}
                  className="mt-10 flex items-center justify-between gap-4 rounded-md border border-line bg-surface/65 p-4 transition-colors hover:border-brand/50"
                >
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand">
                      LIMITED EDITION · 限量发售中
                    </span>
                    <p className="mt-1 text-sm font-medium text-ink">{flagshipDrop.name}</p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
                      限量价 {formatPrice(flagshipDrop.seckill?.seckillPrice)} · 剩余 {flagshipDrop.seckill?.liveStock} 件
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted" />
                </Link>
              )}
            </div>

            {/* Right Asymmetric Studio Photography (7 cols) */}
            <div className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-lg bg-surface">
                <img
                  src="/images/setups/hero-desk.png"
                  alt="MONOFORM 晨光建筑师工作台"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/95 px-5 py-3.5 text-xs">
                  <div className="flex items-center gap-2 text-ink">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    <span className="font-medium">晨光建筑师工作台</span>
                    <span className="text-muted">· MONO 75 / VECTRA M1 / LUMEN BAR / ATELIER 桌垫</span>
                  </div>
                  <Link
                    to="/products/1"
                    className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                  >
                    查看主角键盘
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Curated Products Grid (4 cols desktop / 2 cols mobile) */}
      <section className="editorial-container py-20">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">CURATED OBJECTS</p>
            <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.01em] text-ink md:text-3xl">
              精选器物
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-ink transition-colors hover:text-brand"
          >
            <span>浏览全部 {catalog.length} 件商品</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {catalogLoading ? (
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square rounded-md bg-surface" />
                <div className="mt-3.5 h-3 w-16 rounded bg-surface" />
                <div className="mt-2 h-4 w-3/4 rounded bg-surface" />
                <div className="mt-2 h-3 w-1/2 rounded bg-surface" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-7">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Editorial Desk Setups (Asymmetric Scene + Shop the Setup) */}
      {setups.length > 0 && (
        <section className="border-y border-line bg-surface/55 py-20">
          <div className="editorial-container">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">DESK INSPIRATION</p>
                <h2 className="mt-2 font-serif text-2xl font-normal text-ink md:text-3xl">
                  桌搭灵感 · 成套器物方案
                </h2>
              </div>
              <Link
                to="/setups"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-brand"
              >
                <span>查看全部 {setups.length} 组空间</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Featured Setup Asymmetric Editorial Feature */}
            {heroSetup && (
              <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-7">
                  <div className="overflow-hidden rounded-lg bg-surface">
                    <img
                      src={heroSetup.coverImage}
                      alt={heroSetup.title}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between lg:col-span-5">
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
                      {heroSetup.tag}
                    </span>
                    <h3 className="mt-2.5 font-serif text-2xl font-normal text-ink">{heroSetup.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{heroSetup.curatorNote}</p>

                    {/* Products inside this setup */}
                    <div className="mt-6 divide-y divide-line rounded-md border border-line bg-canvas">
                      {heroSetup.products.map((item) => (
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
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-md border border-line bg-canvas px-4 py-3.5">
                    <div>
                      <p className="text-[11px] text-muted">场景全部 {heroSetup.products.length} 件器物</p>
                      <p className="text-base font-medium tabular-nums text-ink">
                        {formatPrice(heroSetup.bundlePrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSetupBundle(heroSetup)}
                      className="inline-flex h-10 items-center gap-2 rounded-sm bg-brand px-4 text-xs font-medium text-canvas transition-colors hover:bg-brand-hover"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>整套加入购物袋</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Secondary setups strip */}
            {setups.length > 1 && (
              <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2">
                {setups.slice(1).map((setup) => (
                  <div
                    key={setup.id}
                    className="group overflow-hidden rounded-lg border border-line bg-canvas"
                  >
                    <Link to={`/setups#${setup.slug}`} className="block overflow-hidden bg-surface">
                      <img
                        src={setup.coverImage}
                        alt={setup.title}
                        className="product-image-zoom aspect-[16/10] w-full object-cover"
                      />
                    </Link>
                    <div className="flex items-end justify-between gap-4 p-6">
                      <div>
                        <span className="text-[11px] uppercase tracking-[0.14em] text-muted">{setup.tag}</span>
                        <h4 className="mt-1.5 text-lg font-medium text-ink">{setup.title}</h4>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{setup.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddSetupBundle(setup)}
                        className="shrink-0 rounded-sm border border-line px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:bg-brand hover:text-canvas"
                      >
                        组合加购
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Brand Philosophy & Real Service Commitments */}
      <section className="editorial-container py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-brand">CURATOR PHILOSOPHY</p>
            <h2 className="mt-3 font-serif text-3xl font-normal leading-snug text-ink">
              少而精确的选品，
              <br />
              长久可靠的售后承诺。
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-muted">
              MONOFORM 不追求铺满页面的海量 SKU。每一件上架的键盘、鼠标与声学设备，都经过主理人至少 30 天的真实高强度办公测试，确认结构刚性、材质耐候与固件稳定后才会呈现。
            </p>
            <button
              type="button"
              onClick={() => setConciergeOpen(true)}
              className="mt-7 inline-flex items-center gap-2 text-xs font-medium text-brand hover:underline"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>向在线顾问咨询选品或售后条款</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-md border border-line bg-canvas p-6">
              <Sparkles className="h-5 w-5 text-brand" strokeWidth={1.6} />
              <h3 className="mt-5 text-sm font-medium text-ink">主理人实测选品</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                从 CNC 阳极氧化细度、轴体回弹声学到蓝牙多设备切换延迟，拒绝参数虚标与廉价拼装。
              </p>
            </div>
            <div className="rounded-md border border-line bg-canvas p-6">
              <Truck className="h-5 w-5 text-brand" strokeWidth={1.6} />
              <h3 className="mt-5 text-sm font-medium text-ink">顺丰直发与透明履约</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                现货订单 48 小时内发出，满 ¥299 顺丰包邮；限量发售独立锁库存，订单进度实时可查。
              </p>
            </div>
            <div className="rounded-md border border-line bg-canvas p-6">
              <ShieldCheck className="h-5 w-5 text-brand" strokeWidth={1.6} />
              <h3 className="mt-5 text-sm font-medium text-ink">独立审核售后保障</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                支持 7 天无理由退货与核心硬件 2 年质保。退款申请经独立售后专员复核后原路退回，账目清晰透明。
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
