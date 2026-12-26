import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';

export function AdminRiskPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'comp' | 'refunds' | 'guards'>('comp');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-risk'],
    queryFn: () => adminApi.getRiskOverview(),
  });

  const handleResolve = async (id: number) => {
    if (!window.confirm(`确认已完成补偿单 #${id} 的原路人工退款核销吗？`)) return;
    try {
      await adminApi.resolveCompensation(id);
      toast.success(`补偿单 #${id} 已标记为已核销`);
      queryClient.invalidateQueries({ queryKey: ['admin-risk'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err: any) {
      toast.error(err?.message || '核销失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted">RISK & RECONCILIATION</p>
        <h1 className="mt-1 font-serif text-2xl font-normal text-ink">资金风控与异常补偿账本</h1>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'comp', label: `迟到支付补偿 (${data?.compensations.length ?? 0})` },
          { key: 'refunds', label: `已执行退款流水 (${data?.refundRecords.length ?? 0})` },
          { key: 'guards', label: `异步调度裁决台账 (${data?.dispatchGuards.length ?? 0})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as any)}
            className={`rounded-sm px-3.5 py-1.5 text-xs ${
              tab === item.key
                ? 'bg-brand font-medium text-canvas'
                : 'border border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-canvas">
        {isLoading || !data ? (
          <div className="py-12 text-center text-xs text-muted">加载账本数据中...</div>
        ) : tab === 'comp' ? (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface/50 text-muted">
                <th className="px-4 py-3 font-medium">补偿单 ID</th>
                <th className="px-4 py-3 font-medium">订单编号</th>
                <th className="px-4 py-3 font-medium">支付流水号</th>
                <th className="px-4 py-3 font-medium">金额</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.compensations.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">暂无异常支付补偿单</td></tr>
              ) : (
                data.compensations.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 tabular-nums text-muted">#{c.id}</td>
                    <td className="px-4 py-3 font-medium tabular-nums text-ink">{c.orderNo}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">{c.paymentTxId}</td>
                    <td className="px-4 py-3 tabular-nums text-ink">{formatPrice(c.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-sm border px-2 py-0.5 text-[11px] ${
                        c.status === 0 ? 'border-amber-600/30 bg-amber-50 text-amber-800' : 'border-brand/30 bg-brand-soft text-brand'
                      }`}>
                        {c.status === 0 ? '待退款核销' : '已核销'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.status === 0 ? (
                        <button
                          type="button"
                          onClick={() => handleResolve(c.id)}
                          className="inline-flex items-center gap-1 rounded-sm bg-brand px-2.5 py-1 text-[11px] text-canvas hover:bg-brand-hover"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>标记已核销</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted">已完结</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : tab === 'refunds' ? (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface/50 text-muted">
                <th className="px-4 py-3 font-medium">退款单号</th>
                <th className="px-4 py-3 font-medium">订单编号</th>
                <th className="px-4 py-3 font-medium">金额</th>
                <th className="px-4 py-3 font-medium">审核人</th>
                <th className="px-4 py-3 font-medium">时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.refundRecords.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">暂无已执行退款流水</td></tr>
              ) : (
                data.refundRecords.map((r) => (
                  <tr key={r.refundId}>
                    <td className="px-4 py-3 tabular-nums text-muted">{r.refundId}</td>
                    <td className="px-4 py-3 font-medium tabular-nums text-ink">{r.orderNo}</td>
                    <td className="px-4 py-3 tabular-nums text-ink">{formatPrice(r.amount)}</td>
                    <td className="px-4 py-3 text-muted">{r.operatorName}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">{String(r.createTime).replace('T', ' ').slice(0, 19)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface/50 text-muted">
                <th className="px-4 py-3 font-medium">订单编号</th>
                <th className="px-4 py-3 font-medium">买家 ID</th>
                <th className="px-4 py-3 font-medium">裁决状态</th>
                <th className="px-4 py-3 font-medium">回滚完成</th>
                <th className="px-4 py-3 font-medium">更新时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.dispatchGuards.map((g) => (
                <tr key={g.orderNo}>
                  <td className="px-4 py-3 font-medium tabular-nums text-ink">{g.orderNo}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">#{g.userId}</td>
                  <td className="px-4 py-3 text-ink">{g.state}</td>
                  <td className="px-4 py-3 text-muted">{g.rollbackCompleted ? '是' : '否'}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">{String(g.updateTime).replace('T', ' ').slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
