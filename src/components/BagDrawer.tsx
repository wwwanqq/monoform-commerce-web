import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ArrowRight, ShoppingBag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useBagStore } from '../store/bagStore';
import { useAuthStore } from '../store/authStore';
import { orderApi } from '../api/client';
import { formatPrice } from './ProductCard';

export function BagDrawer() {
  const { items, open, setOpen, updateQuantity, removeItem, clearBag } = useBagStore();
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const freeShippingThreshold = 299;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    if (!token) {
      setOpen(false);
      toast.info('请先登录后提交订单');
      navigate('/login?redirect=/orders');
      return;
    }

    setSubmitting(true);
    try {
      const createdOrders = [];
      for (const item of items) {
        const order = await orderApi.createNormalOrder(item.productId, item.quantity);
        createdOrders.push(order);
      }
      clearBag();
      setOpen(false);
      toast.success(
        createdOrders.length === 1
          ? `订单 ${createdOrders[0].orderNo} 已生成，请完成支付`
          : `已成功创建 ${createdOrders.length} 笔订单，请在订单中心完成支付`
      );
      navigate('/orders?tab=0');
    } catch (err: any) {
      toast.error(err?.message || '提交订单失败，请检查库存后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-visibility ${
        open ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className={`drawer-backdrop fixed inset-0 bg-ink/35 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setOpen(false)}
      />

      {/* Slide-over panel */}
      <aside
        className={`drawer-panel fixed right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-line bg-canvas ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="购物袋"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium tracking-wide text-ink">购物袋</h2>
            <span className="text-xs tabular-nums text-muted">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="关闭购物袋"
            className="rounded-sm p-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {items.length > 0 && (
          <div className="border-b border-line bg-surface/60 px-6 py-2.5 text-xs text-muted">
            {remainingForFreeShipping > 0 ? (
              <span>
                再购 <strong className="font-medium tabular-nums text-ink">{formatPrice(remainingForFreeShipping)}</strong> 即可享顺丰包邮配送
              </span>
            ) : (
              <span className="text-brand">已满足顺丰包邮条件 · 48 小时内发出</span>
            )}
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-8 w-8 text-muted/50" strokeWidth={1.3} />
              <p className="mt-4 text-sm text-ink">购物袋目前是空的</p>
              <p className="mt-1 text-xs text-muted">探索精选机械键盘、精密鼠标与桌面器物</p>
              <Link
                to="/products"
                onClick={() => setOpen(false)}
                className="mt-6 inline-flex items-center gap-1.5 rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas transition-colors hover:bg-brand-hover"
              >
                浏览全部器物
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-4">
                  <Link
                    to={`/products/${item.productId}`}
                    onClick={() => setOpen(false)}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-sm bg-surface"
                  >
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${item.productId}`}
                          onClick={() => setOpen(false)}
                          className="line-clamp-1 text-sm font-medium text-ink hover:text-brand"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label="移除商品"
                          className="p-0.5 text-muted transition-colors hover:text-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {item.variantName && (
                        <p className="mt-0.5 text-xs text-muted">{item.variantName}</p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-sm border border-line">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="减少数量"
                          className="flex h-7 w-7 items-center justify-center text-muted hover:text-ink"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums text-ink">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="增加数量"
                          className="flex h-7 w-7 items-center justify-center text-muted hover:text-ink"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums text-ink">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer checkout */}
        {items.length > 0 && (
          <div className="border-t border-line bg-canvas px-6 py-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted">小计（含税）</span>
              <span className="text-lg font-medium tabular-nums text-ink">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              提交后将为您锁定现货库存并跳转至收银台完成支付
            </p>
            <button
              type="button"
              onClick={handleCheckout}
              disabled={submitting}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium text-canvas transition-colors duration-200 hover:bg-brand-hover disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>正在生成订单...</span>
                </>
              ) : (
                <>
                  <span>前往结算</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
