import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { adminApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';

const STATUS_NAMES: Record<number, string> = {
  0: '待支付',
  1: '已支付',
  2: '已取消',
  3: '已完成',
  4: '已退款',
};

export function AdminOrdersPage() {
  const [pageNum, setPageNum] = useState(1);
  const [orderNo, setOrderNo] = useState('');
  const [status, setStatus] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', pageNum, orderNo, status],
    queryFn: () =>
      adminApi.listOrders({
        pageNum,
        pageSize: 20,
        orderNo: orderNo.trim() || undefined,
        status: status === '' ? undefined : Number(status),
      }),
  });

  const records = data?.records || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted">GLOBAL ORDERS</p>
        <h1 className="mt-1 font-serif text-2xl font-normal text-ink">全站订单管理</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-sm border border-line bg-canvas px-3 py-2 sm:w-72">
          <Search className="h-4 w-4 text-muted" />
          <input
            value={orderNo}
            onChange={(e) => {
              setOrderNo(e.target.value);
              setPageNum(1);
            }}
            placeholder="按订单号检索..."
            className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPageNum(1);
          }}
          className="h-9 rounded-sm border border-line bg-canvas px-3 text-xs text-ink focus:border-brand focus:outline-none"
        >
          <option value="">全部状态</option>
          <option value="0">待支付</option>
          <option value="1">已支付</option>
          <option value="2">已取消</option>
          <option value="3">已完成</option>
          <option value="4">已退款</option>
        </select>
        <span className="ml-auto text-xs tabular-nums text-muted">共 {total} 笔订单</span>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-canvas">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-surface/50 text-muted">
              <th className="px-4 py-3 font-medium">订单编号</th>
              <th className="px-4 py-3 font-medium">买家</th>
              <th className="px-4 py-3 font-medium">商品与数量</th>
              <th className="px-4 py-3 font-medium">金额</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">下单时间</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted">加载中...</td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted">暂无匹配订单</td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-surface/30">
                  <td className="px-4 py-3 font-medium tabular-nums text-ink">
                    {r.orderNo}
                    {r.seckillId && (
                      <span className="ml-2 rounded-sm bg-brand-soft px-1.5 py-0.5 text-[10px] text-brand">限量</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {r.username || `用户 #${r.userId}`}
                    <span className="ml-1 text-[11px]">(#{r.userId})</span>
                  </td>
                  <td className="px-4 py-3 text-ink">
                    {r.productName || `商品 #${r.productId}`} × {r.quantity}
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-ink">{formatPrice(r.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-sm border border-line bg-surface px-2 py-0.5 text-[11px] text-ink">
                      {STATUS_NAMES[r.orderStatus] ?? r.orderStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted">
                    {String(r.createTime).replace('T', ' ').slice(0, 19)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => p - 1)}
            className="rounded-sm border border-line px-3 py-1.5 disabled:opacity-40"
          >
            上一页
          </button>
          <span className="tabular-nums text-muted">
            {pageNum} / {totalPages}
          </span>
          <button
            type="button"
            disabled={pageNum >= totalPages}
            onClick={() => setPageNum((p) => p + 1)}
            className="rounded-sm border border-line px-3 py-1.5 disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
