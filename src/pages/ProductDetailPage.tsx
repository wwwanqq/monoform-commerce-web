import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Bell,
  Check,
  ShieldCheck,
  Truck,
  Package,
  Loader2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { orderApi, storeApi } from '../api/client';
import { useBagStore } from '../store/bagStore';
import { useAuthStore } from '../store/authStore';
import { ProductCard, formatPrice } from '../components/ProductCard';
import type { ProductVariant } from '../types/commerce';

export function ProductDetailPage() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const token = useAuthStore((s) => s.token);
  const addItem = useBagStore((s) => s.addItem);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [buyingNow, setBuyingNow] = useState(false);

  // Limited Drop (Seckill) async reservation modal state
  const [dropState, setDropState] = useState<{
    open: boolean;
    orderNo: string | null;
    status: 'SUBMITTING' | 'PENDING' | 'SUCCESS' | 'FAILED';
    message: string;
  }>({ open: false, orderNo: null, status: 'SUBMITTING', message: '' });

  // Subscription state
  const [subscribing, setSubscribing] = useState(false);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['store-product-detail', productId],
    queryFn: () => storeApi.getProductDetail(productId),
    enabled: Number.isFinite(productId) && productId > 0,
  });

  const { data: subscriptions = [], refetch: refetchSubs } = useQuery({
    queryKey: ['user-subscriptions', token],
    queryFn: () => orderApi.getSubscriptions(),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (!product) return;
    const firstVar = product.variants?.[0] || null;
    setSelectedVariant(firstVar);
    setActiveImage(firstVar?.imageUrl || product.gallery?.[0] || product.imageUrl);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [product?.id]);

  if (isLoading) {
    return (
      <div className="editorial-container py-16">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="aspect-square animate-pulse rounded-lg bg-surface lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-24 animate-pulse rounded bg-surface" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-surface" />
            <div className="h-16 w-full animate-pulse rounded bg-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="editorial-container py-24 text-center">
        <p className="text-base text-ink">未找到该商品或商品已下架</p>
        <Link
          to="/products"
          className="mt-5 inline-block rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas"
        >
          返回全部商品
        </Link>
      </div>
    );
  }

  const gallery = product.gallery?.length ? product.gallery : [product.imageUrl];
  const variantDelta = Number(selectedVariant?.priceDelta || 0);
  const unitPrice = Number(product.currentPrice) + variantDelta;

  const seckill = product.seckill;
  const isActiveDrop = product.isSeckill && seckill?.phase === 'ACTIVE';
  const isUpcomingDrop = product.isSeckill && seckill?.phase === 'UPCOMING';
  const dropHasStock = isActiveDrop && (seckill?.liveStock ?? 0) > 0 && !seckill?.localSoldOut;
  const dropSoldOut = isActiveDrop && !dropHasStock;

  const existingSub = seckill
    ? subscriptions.find((s) => String(s.activityId) === String(seckill.id))
    : undefined;

  const handleVariantSelect = (v: ProductVariant) => {
    setSelectedVariant(v);
    if (v.imageUrl) {
      setActiveImage(v.imageUrl);
    }
  };

  const handleAddToBag = () => {
    if (product.stock <= 0) {
      toast.info('当前常规现货暂无库存');
      return;
    }
    addItem(
      {
        productId: product.id,
        name: product.name,
        subtitle: product.keySpec || product.subtitle,
        imageUrl: activeImage || product.imageUrl,
        unitPrice,
        quantity,
        maxStock: product.stock,
        variantId: selectedVariant?.id,
        variantName: selectedVariant?.name,
      },
      true
    );
  };

  const handleDirectBuy = async () => {
    if (!token) {
      toast.info('请先登录后下单购买');
      navigate(`/login?redirect=/products/${product.id}`);
      return;
    }
    if (product.stock < quantity) {
      toast.error('库存不足，请调整购买数量');
      return;
    }
    setBuyingNow(true);
    try {
      const order = await orderApi.createNormalOrder(product.id, quantity);
      toast.success(`订单 ${order.orderNo} 已创建，请完成支付`);
      queryClient.invalidateQueries({ queryKey: ['store-product-detail', productId] });
      navigate(`/orders?highlight=${encodeURIComponent(order.orderNo)}`);
    } catch (err: any) {
      toast.error(err?.message || '下单失败');
    } finally {
      setBuyingNow(false);
    }
  };

  const handleLimitedDropPurchase = async () => {
    if (!seckill) return;
    if (!token) {
      toast.info('请先登录后参与限量发售');
      navigate(`/login?redirect=/products/${product.id}`);
      return;
    }
    setDropState({
      open: true,
      orderNo: null,
      status: 'SUBMITTING',
      message: '正在校验发售资格并锁定限量库存...',
    });

    try {
      const orderNo = await orderApi.executeSeckill(seckill.id, 1);
      setDropState({
        open: true,
        orderNo,
        status: 'PENDING',
        message: '库存已锁定，正在为您异步生成正式订单...',
      });

      // Poll /order/result/{orderNo}
      for (let attempt = 0; attempt < 25; attempt++) {
        await new Promise((r) => setTimeout(r, 700));
        try {
          const res = await orderApi.getSeckillResult(orderNo);
          if (res.status === 'SUCCESS') {
            setDropState({
              open: true,
              orderNo,
              status: 'SUCCESS',
              message: '限量发售下单成功，请在 15 分钟内完成支付。',
            });
            queryClient.invalidateQueries({ queryKey: ['store-product-detail', productId] });
            return;
          }
          if (res.status === 'FAILED') {
            setDropState({
              open: true,
              orderNo,
              status: 'FAILED',
              message: '本场限量库存未能完成建单，已自动释放名额。',
            });
            return;
          }
        } catch {
          // keep polling briefly
        }
      }
      setDropState({
        open: true,
        orderNo,
        status: 'PENDING',
        message: '订单正在后台排队生成，请稍后前往「我的订单」查看。',
      });
    } catch (err: any) {
      setDropState({
        open: true,
        orderNo: null,
        status: 'FAILED',
        message: err?.message || '暂未能抢得本批限量名额',
      });
    }
  };

  const handleToggleSubscription = async (mode: 'start' | 'restock') => {
    if (!seckill) return;
    if (!token) {
      toast.info('请先登录后开启提醒订阅');
      navigate(`/login?redirect=/products/${product.id}`);
      return;
    }
    setSubscribing(true);
    try {
      const curStart = Boolean(existingSub?.on_start);
      const curRestock = Boolean(existingSub?.restock);
      const nextStart = mode === 'start' ? !curStart : curStart;
      const nextRestock = mode === 'restock' ? !curRestock : curRestock;
      await orderApi.setSubscription(seckill.id, nextStart, nextRestock);
      await refetchSubs();
      toast.success(
        (mode === 'start' ? nextStart : nextRestock)
          ? '已开启站内实时提醒，开售或补货时将第一时间通知您'
          : '已取消该场提醒'
      );
    } catch (err: any) {
      toast.error(err?.message || '更新提醒失败（若已购买过本场次则无需订阅）');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-canvas">
      {/* Breadcrumb */}
      <div className="editorial-container pt-6">
        <nav className="flex items-center gap-1.5 text-xs text-muted">
          <Link to="/" className="hover:text-ink">首页</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to={`/products?category=${product.categoryKey}`} className="hover:text-ink">
            {product.categoryName}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate text-ink">{product.name}</span>
        </nav>
      </div>

      {/* Main Split Gallery + Purchase Panel */}
      <section className="editorial-container py-8 md:py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Large Gallery (7 cols) */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-lg bg-surface">
              <img
                src={activeImage || product.imageUrl}
                alt={product.name}
                className="aspect-square w-full object-cover transition-opacity duration-220"
              />
            </div>

            {gallery.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {gallery.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`overflow-hidden rounded-sm border bg-surface transition-all ${
                      activeImage === img ? 'border-brand ring-1 ring-brand' : 'border-line opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${product.name} 视图 ${idx + 1}`} className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Purchase & Spec Panel (5 cols) */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                  {product.brand}
                </span>
                <span className="text-line">/</span>
                <span className="text-[11px] text-muted">{product.categoryName}</span>
                {product.isNew && (
                  <span className="rounded-sm border border-line px-1.5 py-0.5 text-[10px] font-medium text-ink">
                    NEW
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-normal tracking-[-0.015em] text-ink md:text-[34px]">
                {product.name}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{product.subtitle}</p>

              {/* Pricing */}
              <div className="mt-6 flex items-baseline gap-3 border-b border-line pb-6 tabular-nums">
                <span className="text-2xl font-medium text-ink">{formatPrice(unitPrice)}</span>
                {product.originalPrice > unitPrice && (
                  <span className="text-sm text-muted line-through">{formatPrice(product.originalPrice)}</span>
                )}
                <span className="ml-auto text-xs text-muted">
                  {product.stock > 0 ? `现货库存 ${product.stock} 件` : '常规现货暂缺'}
                </span>
              </div>

              {/* Limited Drop (Seckill) Quiet Box */}
              {seckill && (isActiveDrop || isUpcomingDrop) && (
                <div className="mt-6 rounded-md border border-brand/30 bg-brand-soft/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand">
                      {isUpcomingDrop ? '限量发售 · 即将开启' : dropSoldOut ? '限量发售 · 本批已罄' : '限量发售 · 进行中'}
                    </span>
                    <span className="text-xs font-medium tabular-nums text-brand">
                      限量价 {formatPrice(seckill.seckillPrice)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted tabular-nums">
                    {isUpcomingDrop
                      ? `开售时间：${seckill.startTime?.replace('T', ' ').slice(0, 16)} · 本批限量 ${seckill.liveStock} 件`
                      : dropSoldOut
                        ? '本批限量名额已全部锁定，您可以开启补货提醒或选择常规现货。'
                        : `本批剩余 ${seckill.liveStock} 件 · 每位账户限购 1 件`}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {dropHasStock && (
                      <button
                        type="button"
                        onClick={handleLimitedDropPurchase}
                        className="h-9 flex-1 rounded-sm bg-brand px-4 text-xs font-medium text-canvas transition-colors hover:bg-brand-hover"
                      >
                        以 {formatPrice(seckill.seckillPrice)} 参与限量抢购
                      </button>
                    )}
                    {isUpcomingDrop && (
                      <button
                        type="button"
                        disabled={subscribing}
                        onClick={() => handleToggleSubscription('start')}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-4 text-xs font-medium transition-colors ${
                          existingSub?.on_start
                            ? 'border-brand bg-brand text-canvas'
                            : 'border-brand/40 bg-canvas text-brand hover:bg-brand hover:text-canvas'
                        }`}
                      >
                        {existingSub?.on_start ? <Check className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                        <span>{existingSub?.on_start ? '已订阅开售提醒' : '开启开售提醒'}</span>
                      </button>
                    )}
                    {dropSoldOut && (
                      <button
                        type="button"
                        disabled={subscribing}
                        onClick={() => handleToggleSubscription('restock')}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-4 text-xs font-medium transition-colors ${
                          existingSub?.restock
                            ? 'border-brand bg-brand text-canvas'
                            : 'border-brand/40 bg-canvas text-brand hover:bg-brand hover:text-canvas'
                        }`}
                      >
                        {existingSub?.restock ? <Check className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                        <span>{existingSub?.restock ? '已订阅补货提醒' : '开启补货提醒'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Variants / Spec switcher */}
              {product.variants && product.variants.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">规格与配色</span>
                    <span className="text-muted">{selectedVariant?.name}</span>
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    {product.variants.map((v) => {
                      const active = selectedVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleVariantSelect(v)}
                          className={`flex items-center justify-between rounded-sm border px-3.5 py-2.5 text-left text-xs transition-colors duration-180 ${
                            active
                              ? 'border-brand bg-brand-soft/40 text-ink font-medium'
                              : 'border-line bg-canvas text-ink hover:border-ink/40'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            {v.colorHex && (
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-ink/20"
                                style={{ backgroundColor: v.colorHex }}
                              />
                            )}
                            <span>{v.name}</span>
                          </span>
                          {v.priceDelta ? (
                            <span className="tabular-nums text-muted">+{formatPrice(v.priceDelta)}</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Purchase CTA */}
              <div className="mt-6 flex items-center gap-3">
                <div className="inline-flex h-11 items-center rounded-sm border border-line bg-canvas">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="减少数量"
                    className="flex h-full w-10 items-center justify-center text-muted hover:text-ink"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm tabular-nums text-ink">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="增加数量"
                    className="flex h-full w-10 items-center justify-center text-muted hover:text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToBag}
                  disabled={product.stock <= 0}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-sm bg-brand px-5 text-sm font-medium text-canvas transition-colors duration-200 hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{product.stock > 0 ? '加入购物袋' : '暂时缺货'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleDirectBuy}
                disabled={buyingNow || product.stock <= 0}
                className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-ink bg-canvas text-sm font-medium text-ink transition-colors duration-200 hover:bg-ink hover:text-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                {buyingNow ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>立即购买 · {formatPrice(unitPrice * quantity)}</span>
              </button>

              {/* Service Guarantees */}
              <div className="mt-7 space-y-2.5 border-t border-line pt-5 text-xs text-muted">
                <div className="flex items-center gap-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.6} />
                  <span>48 小时内顺丰直发，订单满 ¥299 免运费</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.6} />
                  <span>{product.warrantyNote}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.6} />
                  <span>连接方式：{product.connectivity} {product.switchType && product.switchType !== '无' ? `· 轴体：${product.switchType}` : ''}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Immersive Dark Flagship Craft Section (for flagship hardware) */}
      {product.isFlagshipDark && (
        <section className="mt-8 bg-obsidian text-canvas">
          <div className="editorial-container py-20 md:py-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/55">MATERIAL & CRAFT</p>
                <h2 className="mt-4 font-serif text-3xl font-normal leading-snug text-canvas md:text-4xl">
                  克制的工业材质，
                  <br />
                  经得起近距离审视。
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-canvas/70">
                  {product.description}
                </p>
                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-canvas/15 pt-6">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-canvas/50">FINISH</p>
                    <p className="mt-1.5 text-sm text-canvas">{product.colorway} · 细砂哑光</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-canvas/50">INTERFACE</p>
                    <p className="mt-1.5 text-sm text-canvas">{product.connectivity}</p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-lg border border-canvas/10 bg-[#1B1C1B]">
                  <img
                    src="/images/products/flagship-dark-macro.png"
                    alt={`${product.name} 材质细节`}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Below-the-fold Editorial Specs: Highlights, Scenarios, Tech Specs, Package, After-Sale */}
      <div className="editorial-container divide-y divide-line py-16">
        {/* Highlights */}
        {product.highlights && product.highlights.length > 0 && (
          <section className="py-12 first:pt-0">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">HIGHLIGHTS</p>
                <h2 className="mt-2 font-serif text-2xl font-normal text-ink">设计亮点</h2>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8">
                {product.highlights.map((h, idx) => (
                  <div key={idx} className="rounded-md border border-line bg-canvas p-6">
                    <span className="text-[11px] tabular-nums text-brand">0{idx + 1}</span>
                    <h3 className="mt-2 text-sm font-medium text-ink">{h.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{h.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Usage Scenarios */}
        {product.scenarios && product.scenarios.length > 0 && (
          <section className="py-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">SCENARIOS</p>
                <h2 className="mt-2 font-serif text-2xl font-normal text-ink">适用场景</h2>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8">
                {product.scenarios.map((s, idx) => (
                  <div key={idx} className="rounded-md bg-surface/75 p-6">
                    <h3 className="text-sm font-medium text-ink">{s.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{s.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Technical Specifications */}
        {product.specs && product.specs.length > 0 && (
          <section className="py-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted">SPECIFICATIONS</p>
                <h2 className="mt-2 font-serif text-2xl font-normal text-ink">技术参数</h2>
              </div>
              <div className="lg:col-span-8">
                <dl className="divide-y divide-line border-t border-line">
                  {product.specs.map((sp, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-3">
                      <dt className="text-xs text-muted">{sp.label}</dt>
                      <dd className="text-xs font-medium text-ink sm:col-span-2">{sp.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
        )}

        {/* Package List & After-Sale Policy */}
        <section className="py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted">IN THE BOX & CARE</p>
              <h2 className="mt-2 font-serif text-2xl font-normal text-ink">包装清单与售后</h2>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:col-span-8">
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wider text-ink">包装清单</h3>
                <ul className="mt-3.5 space-y-2 text-xs text-muted">
                  {(product.packageList?.length ? product.packageList : [`${product.name} 本体 × 1`, '使用手册与质保卡 × 1']).map(
                    (item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 rounded-full bg-brand" />
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wider text-ink">售后与退换政策</h3>
                <p className="mt-3.5 text-xs leading-relaxed text-muted">
                  {product.warrantyNote}。收到商品 7 日内如不影响二次销售可无理由退货；硬件质量问题可在「我的订单」发起售后申请，由独立审核专员核验后原路全额退款。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {product.relatedProducts && product.relatedProducts.length > 0 && (
          <section className="pt-14">
            <h2 className="font-serif text-2xl font-normal text-ink">同类精选器物</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {product.relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Limited Drop Async Progress Modal */}
      {dropState.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/45" onClick={() => dropState.status !== 'SUBMITTING' && setDropState((s) => ({ ...s, open: false }))} />
          <div className="relative z-10 w-full max-w-md rounded-md border border-line bg-canvas p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-brand">LIMITED EDITION DROP</span>
              {dropState.status !== 'SUBMITTING' && (
                <button
                  type="button"
                  onClick={() => setDropState((s) => ({ ...s, open: false }))}
                  className="text-muted hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-5 flex flex-col items-center py-4 text-center">
              {(dropState.status === 'SUBMITTING' || dropState.status === 'PENDING') && (
                <Loader2 className="h-7 w-7 animate-spin text-brand" />
              )}
              {dropState.status === 'SUCCESS' && (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Check className="h-5 w-5" />
                </div>
              )}
              <p className="mt-4 text-sm font-medium text-ink">{dropState.message}</p>
              {dropState.orderNo && (
                <p className="mt-2 rounded-sm bg-surface px-3 py-1 text-xs tabular-nums text-muted">
                  订单编号：{dropState.orderNo}
                </p>
              )}
            </div>

            <div className="mt-4 flex gap-2.5">
              {dropState.status === 'SUCCESS' && dropState.orderNo ? (
                <button
                  type="button"
                  onClick={() => {
                    setDropState((s) => ({ ...s, open: false }));
                    navigate(`/orders?highlight=${encodeURIComponent(dropState.orderNo!)}`);
                  }}
                  className="h-10 flex-1 rounded-sm bg-brand text-xs font-medium text-canvas hover:bg-brand-hover"
                >
                  前往订单中心支付
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDropState((s) => ({ ...s, open: false }))}
                  className="h-10 flex-1 rounded-sm border border-line text-xs text-ink hover:bg-surface"
                >
                  关闭
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
