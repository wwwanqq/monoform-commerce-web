import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi, supportApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';

const STATE_LABELS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: '待审核', cls: 'border-amber-600/30 bg-amber-50 text-amber-800' },
  REFUNDED: { label: '已批准退款', cls: 'border-brand/30 bg-brand-soft text-brand' },
  REJECTED: { label: '已驳回', cls: 'border-line bg-surface text-muted' },
  CANCELLED: { label: '买家撤回', cls: 'border-line bg-surface text-muted' },
};

export function AdminAfterSalesPage() {
  const queryClient = useQueryClient();
  const [filterState, setFilterState] = useState('ALL');
  const [busyOrder, setBusyOrder] = useState<string | null>(null);

  const { data: pendingQueue = [], isLoading: loadingPending } = useQuery({
    queryKey: ['reviewer-pending-queue'],
    queryFn: () => supportApi.getPendingReviews(),
  });

  const { data: allRecords = [], isLoading: loadingAll } = useQuery({
    queryKey: ['admin-after-sales', filterState],
    queryFn: () => adminApi.listAfterSales(filterState),
  });

  const handleDecision = async (orderNo: string, approve: boolean) => {
    const confirmMsg = approve
      ? `确认批准订单 ${orderNo} 的全额原路退款吗？提交后将触发跨服务幂等退款记账。`
      : `确认驳回订单 ${orderNo} 的售后申请吗？`;
    if (!window.confirm(confirmMsg)) return;

    setBusyOrder(orderNo);
    try {
      await supportApi.reviewAfterSale(orderNo, approve);
      toast.success(approve ? `订单 ${orderNo} 已核准并执行原路退款` : `已驳回订单 ${orderNo} 的售后申请`);
      queryClient.invalidateQueries({ queryKey: ['reviewer-pending-queue'] });
      queryClient.invalidateQueries({ queryKey: ['admin-after-sales'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err: any) {
      toast.error(err?.message || '审核操作失败');
    } finally {
      setBusyOrder(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted">SEPARATION OF DUTIES REVIEW</p>
        <h1 className="mt-1 font-serif text-2xl font-normal text-ink">独立售后审核工作台</h1>
        <p className="mt-1.5 text-xs text-muted">
          系统自动执行职责分离校验（SoD）：审核专员仅处理非本人名下的待审售后工单，核准后原子写入退款账本。
        </p>
      </div>

      {/* Pending Actionable Queue */}
      <section>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-medium text-ink">当前待我审核 ({pendingQueue.length})</h2>
        </div>

        {loadingPending ? (
          <div className="mt-3 h-24 animate-pulse rounded-md bg-surface" />
        ) : pendingQueue.length === 0 ? (
          <div className="mt-3 rounded-md border border-line bg-surface/40 p-8 text-center text-xs text-muted">
            目前没有待处理的售后退款工单。
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            {pendingQueue.map((item) => (
              <div key={item.order_no} className="rounded-md border border-brand/35 bg-canvas p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium tabular-nums text-ink">{item.order_no}</p>
                    <p className="mt-0.5 text-xs text-muted">买家 ID #{item.user_id}</p>
                  </div>
                  <span className="text-base font-medium tabular-nums text-ink">{formatPrice(item.amount)}</span>
                </div>
                <p className="mt-3 rounded-sm bg-surface/70 p-3 text-xs leading-relaxed text-ink">
                  申请原因：{item.reason}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={busyOrder === item.order_no}
                    onClick={() => handleDecision(item.order_no, true)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-sm bg-brand px-3 text-xs font-medium text-canvas hover:bg-brand-hover disabled:opacity-60"
                  >
                    {busyOrder === item.order_no ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>批准原路退款</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyOrder === item.order_no}
                    onClick={() => handleDecision(item.order_no, false)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-line px-4 text-xs text-ink hover:border-ink disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>驳回</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All After-Sale History */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-ink">全量售后台账</h2>
          <div className="flex gap-1.5">
            {['ALL', 'PENDING', 'REFUNDED', 'REJECTED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterState(st)}
                className={`rounded-sm px-2.5 py-1 text-xs ${
                  filterState === st
                    ? 'bg-brand text-canvas'
                    : 'border border-line bg-canvas text-muted hover:text-ink'
                }`}
              >
                {st === 'ALL' ? '全部' : STATE_LABELS[st]?.label || st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-line bg-canvas">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface/50 text-muted">
                <th className="px-4 py-3 font-medium">订单编号</th>
                <th className="px-4 py-3 font-medium">买家 / 商品</th>
                <th className="px-4 py-3 font-medium">金额</th>
                <th className="px-4 py-3 font-medium">原因</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">更新时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loadingAll ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">加载中...</td>
                </tr>
              ) : allRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">暂无售后记录</td>
                </tr>
              ) : (
                allRecords.map((r) => {
                  const st = STATE_LABELS[r.state] || { label: r.state, cls: 'border-line bg-surface text-muted' };
                  return (
                    <tr key={r.orderNo}>
                      <td className="px-4 py-3 font-medium tabular-nums text-ink">{r.orderNo}</td>
                      <td className="px-4 py-3 text-muted">
                        <p className="text-ink">{r.productName || '-'}</p>
                        <p className="text-[11px]">{r.username || `#${r.userId}`}</p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-ink">{formatPrice(r.amount)}</td>
                      <td className="max-w-[240px] truncate px-4 py-3 text-muted">{r.reason}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-sm border px-2 py-0.5 text-[11px] ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted">
                        {r.updatedAt ? String(r.updatedAt).replace('T', ' ').slice(0, 19) : '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
