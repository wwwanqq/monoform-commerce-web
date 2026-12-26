import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { RefreshCw, ArrowUpRight, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard(),
  });

  const handleWarmup = async (id: number) => {
    try {
      const res = await adminApi.warmupSeckill(id);
      toast.success(`场次 #${id} 已同步预热 ${res.syncedStock} 件至 Redis，并清除售罄标记`);
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err: any) {
      toast.error(err?.message || '预热失败');
    }
  };

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-surface" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-md bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  const { kpi, dailyTrend, seckillHealth } = data;
  const isAdmin = data.scopes.includes('activity:manage');

  const kpiCards = [
    { label: '累计成交额 (GMV)', value: formatPrice(kpi.gmv), sub: `已支付 ${kpi.paidOrders} · 已完成 ${kpi.completedOrders}` },
    { label: '全站总订单', value: String(kpi.totalOrders), sub: `待支付 ${kpi.pendingOrders} · 已退款 ${kpi.refundedOrders}` },
    { label: '待审售后工单', value: String(kpi.pendingAfterSales), sub: '需要独立专员复核', to: '/admin/after-sales', highlight: kpi.pendingAfterSales > 0 },
    { label: '待核销补偿单', value: String(kpi.pendingCompensations), sub: `上架商品 ${kpi.activeProducts}/${kpi.totalProducts} · 低库存 ${kpi.lowStockProducts}`, to: isAdmin ? '/admin/risk' : undefined, highlight: kpi.pendingCompensations > 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b border-line pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">OVERVIEW</p>
          <h1 className="mt-1 font-serif text-2xl font-normal text-ink">经营与履约概览</h1>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-canvas px-3 text-xs text-ink hover:border-ink"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>刷新数据</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-md border p-5 ${
              card.highlight ? 'border-brand/40 bg-brand-soft/40' : 'border-line bg-canvas'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">{card.label}</span>
              {card.to && (
                <Link to={card.to} className="text-muted hover:text-brand">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <p className="mt-3 text-2xl font-medium tabular-nums text-ink">{card.value}</p>
            <p className="mt-1.5 text-[11px] text-muted">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts + Order Status Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-line bg-canvas p-6 lg:col-span-8">
          <h2 className="text-sm font-medium text-ink">近 7 日订单与成交趋势</h2>
          <p className="mt-1 text-xs text-muted">统计口径：每日创建订单量与实付成交金额（元）</p>
          <div className="mt-5 h-64 w-full">
            {dailyTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted">近 7 日暂无订单数据</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E5" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#737373' }} axisLine={{ stroke: '#E8E8E5' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#737373' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FAFAF8',
                      borderColor: '#E8E8E5',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" name="成交额 (¥)" fill="#304236" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-md border border-line bg-canvas p-6 lg:col-span-4">
          <h2 className="text-sm font-medium text-ink">订单状态分布</h2>
          <div className="mt-5 space-y-3.5 text-xs">
            {[
              { label: '待支付', value: kpi.pendingOrders },
              { label: '已支付', value: kpi.paidOrders },
              { label: '已完成', value: kpi.completedOrders },
              { label: '已取消', value: kpi.cancelledOrders },
              { label: '已退款', value: kpi.refundedOrders },
            ].map((row) => {
              const pct = kpi.totalOrders > 0 ? Math.round((row.value / kpi.totalOrders) * 100) : 0;
              return (
                <div key={row.label}>
                  <div className="flex justify-between tabular-nums">
                    <span className="text-muted">{row.label}</span>
                    <span className="font-medium text-ink">
                      {row.value} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                    <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Seckill Inventory Sync Monitor */}
      <div className="rounded-md border border-line bg-canvas p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-ink">限量发售库存水位监控</h2>
            <p className="mt-1 text-xs text-muted">核对 MySQL 持久化库存与 Redis 实时扣减库存一致性</p>
          </div>
          {isAdmin && (
            <Link to="/admin/seckill" className="text-xs font-medium text-brand hover:underline">
              管理全部场次
            </Link>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2.5 font-medium">场次</th>
                <th className="py-2.5 font-medium">商品</th>
                <th className="py-2.5 font-medium">阶段</th>
                <th className="py-2.5 font-medium">限量价</th>
                <th className="py-2.5 font-medium">MySQL / Redis 库存</th>
                <th className="py-2.5 font-medium">本地售罄标记</th>
                {isAdmin && <th className="py-2.5 text-right font-medium">操作</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {seckillHealth.map((s) => {
                const drift = s.redisStock === null || s.redisStock !== s.mysqlStock;
                return (
                  <tr key={s.id}>
                    <td className="py-3 tabular-nums text-muted">#{s.id}</td>
                    <td className="py-3 font-medium text-ink">{s.productName}</td>
                    <td className="py-3">
                      <span className="rounded-sm border border-line bg-surface px-2 py-0.5 text-[11px] text-ink">
                        {s.phase}
                      </span>
                    </td>
                    <td className="py-3 tabular-nums text-ink">{formatPrice(s.seckillPrice)}</td>
                    <td className="py-3 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{s.mysqlStock} / {s.redisStock ?? '未预热'}</span>
                        {drift && <AlertCircle className="h-3.5 w-3.5 text-amber-600" />}
                      </span>
                    </td>
                    <td className="py-3 text-muted">{s.localSoldOut ? '已标记售罄' : '正常'}</td>
                    {isAdmin && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleWarmup(s.id)}
                          className="rounded-sm border border-line px-2.5 py-1 text-[11px] text-ink hover:border-brand hover:text-brand"
                        >
                          同步预热
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
