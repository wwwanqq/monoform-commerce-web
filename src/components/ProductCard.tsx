import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { CatalogProduct } from '../types/commerce';
import { useBagStore } from '../store/bagStore';

interface ProductCardProps {
  product: CatalogProduct;
}

export function formatPrice(amount: number | string | undefined) {
  const num = Number(amount || 0);
  return `¥${num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useBagStore((s) => s.addItem);
  const [justAdded, setJustAdded] = useState(false);

  const isActiveDrop = product.isSeckill && product.seckill?.phase === 'ACTIVE';
  const isUpcomingDrop = product.isSeckill && product.seckill?.phase === 'UPCOMING';
  const dropSoldOut = isActiveDrop && ((product.seckill?.liveStock ?? 0) <= 0 || product.seckill?.localSoldOut);
  const outOfStock = product.stock <= 0 && !isActiveDrop;

  const displayPrice = isActiveDrop && !dropSoldOut ? product.seckill!.seckillPrice : product.currentPrice;
  const hasStrikePrice = product.originalPrice > displayPrice;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) {
      toast.info('常规现货已售罄，请进入详情页订阅补货提醒');
      return;
    }
    const defaultVariant = product.variants?.[0];
    addItem(
      {
        productId: product.id,
        name: product.name,
        subtitle: product.keySpec || product.subtitle,
        imageUrl: product.imageUrl,
        unitPrice: product.currentPrice,
        quantity: 1,
        maxStock: product.stock,
        variantId: defaultVariant?.id,
        variantName: defaultVariant?.name,
      },
      true
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col focus:outline-none"
    >
      {/* Unified #F3F3F1 studio frame */}
      <div className="relative aspect-square w-full overflow-hidden rounded-md bg-surface">
        <img
          src={product.imageUrl || '/images/products/mono-75-keyboard.png'}
          alt={product.name}
          loading="lazy"
          className="product-image-zoom h-full w-full object-cover"
        />

        {/* Quiet editorial tag (strictly restrained) */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
          {isActiveDrop && !dropSoldOut && (
            <span className="rounded-sm bg-brand px-2 py-0.5 text-[11px] font-medium tracking-wider text-canvas">
              限量发售
            </span>
          )}
          {isUpcomingDrop && (
            <span className="rounded-sm bg-ink/85 px-2 py-0.5 text-[11px] font-medium tracking-wider text-canvas">
              即将开售
            </span>
          )}
          {dropSoldOut && (
            <span className="rounded-sm border border-line bg-canvas/90 px-2 py-0.5 text-[11px] font-medium tracking-wider text-muted">
              限量已罄
            </span>
          )}
          {!isActiveDrop && !isUpcomingDrop && !dropSoldOut && product.isNew && (
            <span className="rounded-sm border border-line bg-canvas/90 px-2 py-0.5 text-[11px] font-medium tracking-wider text-ink">
              NEW
            </span>
          )}
        </div>

        {/* Quick add button */}
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={outOfStock}
          aria-label={`加入购物袋 ${product.name}`}
          className="absolute bottom-3 right-3 flex h-9 items-center gap-1.5 rounded-sm border border-line bg-canvas/95 px-3 text-xs font-medium text-ink opacity-95 transition-all duration-200 hover:border-brand hover:bg-brand hover:text-canvas disabled:cursor-not-allowed disabled:opacity-40 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>已加入</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              <span>{outOfStock ? '暂缺' : '加购'}</span>
            </>
          )}
        </button>
      </div>

      {/* Product meta */}
      <div className="mt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.12em] text-muted">{product.brand}</span>
          {product.colorway && (
            <span className="text-[11px] text-muted">{product.colorway}</span>
          )}
        </div>
        <h3 className="line-clamp-1 text-[15px] font-medium tracking-[-0.01em] text-ink transition-colors duration-180 group-hover:text-brand">
          {product.name}
        </h3>
        <p className="line-clamp-1 text-[13px] text-muted">
          {product.keySpec || product.subtitle}
        </p>
        <div className="mt-1 flex items-baseline gap-2 tabular-nums">
          <span className="text-[15px] font-medium text-ink">{formatPrice(displayPrice)}</span>
          {hasStrikePrice && (
            <span className="text-xs text-muted line-through">{formatPrice(product.originalPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
