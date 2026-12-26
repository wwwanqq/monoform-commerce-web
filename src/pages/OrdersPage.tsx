import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, XCircle, RotateCcw, MessageSquare, Loader2, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import { orderApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useConciergeStore } from '../store/conciergeStore';
import { formatPrice } from '../components/ProductCard';
import type { AfterSaleRecord, OrderDTO } from '../types/commerce';

const STATUS_TABS = [
  { key: 'all', label: '全部订单', value: undefined },
  { key: '0', label: '待支付', value: 0 },
  { key: '1', label: '已支付', value: 1 },
  { key: '2', label: '已取消', value: 2 },
  { key: '4', label: '已退款', value: 4 },
];

const STATUS_STYLE: Record<number, { label: string; cls: string }> = {
  0: { label: '待支付', cls: 'border-amber-600/30 bg-amber-50 text-amber-800' },
  1: { label: '已支付', cls: 'border-brand/30 bg-brand-soft text-brand' },
  2: { label: '已取消', cls: 'border-line bg-surface text-muted' },
  3: { label: '已完成', cls: 'border-brand/30 bg-brand-soft text-brand' },
  4: { label: '已退款', cls: 'border-line bg-surface text-ink' },
};

const AFTERSALE_LABEL: Record<string, string> = {
  PENDING: '售后审核中',
  REFUNDED: '已核准退款',
  REJECTED: '售后已驳回',
  CANCELLED: '已撤回申请',
};

export function OrdersPage() {
  const token = useAuthStore((s) => s.token);
  const openWithPrompt = useConciergeStore((s) => s.openWithPrompt);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabKey = searchParams.get('tab') || 'all';
  const highlightOrderNo = searchParams.get('highlight');
  const activeTab = STATUS_TABS.find((t) => t.key === tabKey) || STATUS_TABS[0];

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [payingOrder, setPayingOrder] = useState<OrderDTO | null>(null);
  const [afterSaleTarget, setAfterSaleTarget] = useState<OrderDTO | null>(null);
  const [afterSaleReason, setAfterSaleReason] = useState('收到后与桌面尺寸/风格不太匹配，申请无理由退货退款');
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: afterSales = [], refetch: refetchAfterSales } = useQuery({
    queryKey: ['my-after-sales', token],
    queryFn: () => orderApi.getAfterSales('recent'),
    enabled: Boolean(token),
  });

  const afterSaleMap = new Map<string, AfterSaleRecord>();
  for (const item of afterSales) {
    afterSaleMap.set(item.order_no, item);
  }

  const loadOrders = async (append = false) => {
    if (!token) return;
    setLoadingOrders(true);
    try {
      const last = append && orders.length > 0 ? orders[orders.length - 1] : undefined;
      const list = await orderApi.getOrderListCursor({
        status: activeTab.value,
        cursorCreateTime: last?.createTime,
        cursorId: last?.id,
        pageSize: 15,
      });
      setOrders((prev) => (append ? [...prev, ...list] : list));
      setHasMore(list.length === 15);
    } catch (err: any) {
      toast.error(err?.message || '加载订单失败');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadOrders(false);
  }, [token, activeTab.key]);

  if (!token) {
    return (
      <div className="editorial-container py-24 text-center">
        <p className="text-sm text-ink">请先登录以查看您的订单记录</p>
        <Link
          to="/login?redirect=/orders"
          className="mt-5 inline-block rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas"
        >
          前往登录
        </Link>
      </div>
    );
  }

  const handleConfirmPay = async () => {
    if (!payingOrder) return;
    setBusyId(`pay_${payingOrder.id}`);
    try {
      await orderApi.payOrder(payingOrder.id);
      toast.success(`订单 ${payingOrder.orderNo} 支付成功`);
      setPayingOrder(null);
      await loadOrders(false);
      queryClient.invalidateQueries({ queryKey: ['store-catalog'] });
    } catch (err: any) {
      toast.error(err?.message || '支付失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (order: OrderDTO) => {
    if (!window.confirm(`确认取消订单 ${order.orderNo} 吗？取消后占用库存将立即释放。`)) return;
    setBusyId(`cancel_${order.id}`);
    try {
      await orderApi.cancelOrder(order.id);
      toast.success('订单已取消');
      await loadOrders(false);
    } catch (err: any) {
      toast.error(err?.message || '取消失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitAfterSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!afterSaleTarget || !afterSaleReason.trim()) return;
    setBusyId(`as_${afterSaleTarget.orderNo}`);
    try {
      await orderApi.applyAfterSale(afterSaleTarget.orderNo, afterSaleReason.trim());
      toast.success('售后申请已提交，独立售后专员将尽快复核');
      setAfterSaleTarget(null);
      await refetchAfterSales();
    } catch (err: any) {
      toast.error(err?.message || '提交售后失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelAfterSale = async (orderNo: string) => {
    setBusyId(`cas_${orderNo}`);
    try {
      await orderApi.cancelAfterSale(orderNo);
      toast.success('已撤回售后申请');
      await refetchAfterSales();
    } catch (err: any) {
      toast.error(err?.message || '撤回失败');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="editorial-container py-12 md:py-16">
      <div className="border-b border-line pb-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted">ORDERS & AFTER-SALE</p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-ink">我的订单</h1>
      </div>

      {/* Status Tabs */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSearchParams(t.key === 'all' ? {} : { tab: t.key }, { replace: true })}
            className={`shrink-0 rounded-sm px-3.5 py-1.5 text-xs transition-colors ${
              activeTab.key === t.key
                ? 'bg-brand font-medium text-canvas'
                : 'border border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="mt-6 space-y-4">
        {loadingOrders && orders.length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-md bg-surface" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-md border border-line bg-surface/40 py-20 text-center">
            <p className="text-sm text-ink">当前分类下暂无订单</p>
            <Link
              to="/products"
              className="mt-5 inline-block rounded-sm bg-brand px-5 py-2 text-xs font-medium text-canvas"
            >
              去逛逛精选器物
            </Link>
          </div>
        ) : (
          orders.map((order) => {
            const st = STATUS_STYLE[order.orderStatus] || { label: order.orderStatusDesc, cls: 'border-line bg-surface text-muted' };
            const afterSale = afterSaleMap.get(order.orderNo);
            const isHighlighted = highlightOrderNo === order.orderNo;

            return (
              <div
                key={order.id}
                className={`rounded-md border bg-canvas p-5 transition-colors ${
                  isHighlighted ? 'border-brand ring-1 ring-brand/30' : 'border-line'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-medium tabular-nums text-ink">{order.orderNo}</span>
                    <span className="tabular-nums text-muted">{order.createTime}</span>
                    {order.seckillId && (
                      <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                        限量发售
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {afterSale && (
                      <span className="rounded-sm border border-line bg-surface px-2 py-0.5 text-[11px] text-ink">
                        {AFTERSALE_LABEL[afterSale.state] || afterSale.state}
                      </span>
                    )}
                    <span className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <Link
                      to={`/products/${order.productId}`}
                      className="text-sm font-medium text-ink hover:text-brand"
                    >
                      {order.productName || `商品 #${order.productId}`}
                    </Link>
                    <p className="mt-1 text-xs tabular-nums text-muted">
                      数量 × {order.quantity} · 实付金额 <strong className="font-medium text-ink">{formatPrice(order.totalAmount)}</strong>
                    </p>
                  </div>

                  {/* Order Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {order.orderStatus === 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPayingOrder(order)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-brand px-3.5 text-xs font-medium text-canvas hover:bg-brand-hover"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>立即支付</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `cancel_${order.id}`}
                          onClick={() => handleCancelOrder(order)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-3 text-xs text-muted hover:border-ink hover:text-ink"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>取消订单</span>
                        </button>
                      </>
                    )}

                    {order.orderStatus === 1 && (!afterSale || afterSale.state === 'REJECTED' || afterSale.state === 'CANCELLED') && (
                      <button
                        type="button"
                        onClick={() => setAfterSaleTarget(order)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-3 text-xs text-ink hover:border-brand hover:text-brand"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>申请售后退款</span>
                      </button>
                    )}

                    {afterSale?.state === 'PENDING' && (
                      <button
                        type="button"
                        disabled={busyId === `cas_${order.orderNo}`}
                        onClick={() => handleCancelAfterSale(order.orderNo)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-3 text-xs text-muted hover:border-ink hover:text-ink"
                      >
                        <span>撤回售后申请</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        openWithPrompt(
                          order.orderStatus === 1
                            ? `请帮我为订单 ${order.orderNo} 申请售后退款，原因是与桌面搭配不符`
                            : `请帮我查看订单 ${order.orderNo} 的履约与政策说明`
                        )
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line px-3 text-xs text-muted hover:border-ink hover:text-ink"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>咨询顾问</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {hasMore && (
          <div className="pt-4 text-center">
            <button
              type="button"
              disabled={loadingOrders}
              onClick={() => loadOrders(true)}
              className="rounded-sm border border-line px-6 py-2 text-xs text-ink hover:border-ink disabled:opacity-50"
            >
              {loadingOrders ? '加载中...' : '加载更多订单'}
            </button>
          </div>
        )}
      </div>

      {/* Checkout Payment Modal */}
      {payingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setPayingOrder(null)} />
          <div className="relative z-10 w-full max-w-md rounded-md border border-line bg-canvas p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-ink">收银台确认支付</span>
              <button type="button" onClick={() => setPayingOrder(null)} className="text-muted hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">订单编号</span>
                <span className="tabular-nums text-ink">{payingOrder.orderNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">商品</span>
                <span className="text-ink">{payingOrder.productName} × {payingOrder.quantity}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3">
                <span className="text-muted">应付金额</span>
                <span className="text-lg font-medium tabular-nums text-ink">{formatPrice(payingOrder.totalAmount)}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={busyId === `pay_${payingOrder.id}`}
              onClick={handleConfirmPay}
              className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium text-canvas hover:bg-brand-hover disabled:opacity-60"
            >
              {busyId === `pay_${payingOrder.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              <span>确认支付 {formatPrice(payingOrder.totalAmount)}</span>
            </button>
          </div>
        </div>
      )}

      {/* After-Sale Modal */}
      {afterSaleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setAfterSaleTarget(null)} />
          <form
            onSubmit={handleSubmitAfterSale}
            className="relative z-10 w-full max-w-md rounded-md border border-line bg-canvas p-6"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="text-sm font-medium text-ink">提交售后退款申请</span>
              <button type="button" onClick={() => setAfterSaleTarget(null)} className="text-muted hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs text-muted">
              订单 <span className="font-medium text-ink">{afterSaleTarget.orderNo}</span> · 申请金额 {formatPrice(afterSaleTarget.totalAmount)}
            </p>
            <label className="mt-4 block text-xs font-medium text-ink">申请原因</label>
            <textarea
              rows={3}
              maxLength={200}
              value={afterSaleReason}
              onChange={(e) => setAfterSaleReason(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-line bg-canvas p-3 text-xs text-ink focus:border-brand focus:outline-none"
            />
            <div className="mt-5 flex gap-2.5">
              <button
                type="submit"
                disabled={busyId === `as_${afterSaleTarget.orderNo}`}
                className="h-10 flex-1 rounded-sm bg-brand text-xs font-medium text-canvas hover:bg-brand-hover disabled:opacity-60"
              >
                提交申请
              </button>
              <button
                type="button"
                onClick={() => setAfterSaleTarget(null)}
                className="h-10 rounded-sm border border-line px-4 text-xs text-ink hover:bg-surface"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
