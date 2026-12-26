import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Flame, Pencil, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';
import type { AdminSeckillItem } from '../../types/commerce';

function defaultWindow() {
  const now = new Date();
  const end = new Date(now.getTime() + 4 * 3600 * 1000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return { start: fmt(now), end: fmt(end) };
}

export function AdminSeckillPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSeckillItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    productId: '',
    seckillPrice: '',
    seckillStock: '10',
    startTime: defaultWindow().start,
    endTime: defaultWindow().end,
    status: 1,
    syncRedis: true,
  });

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['admin-seckill'],
    queryFn: () => adminApi.listSeckill(),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['admin-products-picker'],
    queryFn: () => adminApi.listProducts(),
  });

  const openCreate = () => {
    const win = defaultWindow();
    const usedIds = new Set(campaigns.map((c) => c.productId));
    const available = products.find((p) => !usedIds.has(p.id));
    setEditing(null);
    setForm({
      productId: available ? String(available.id) : '',
      seckillPrice: available ? String(Math.round(available.currentPrice * 0.85)) : '',
      seckillStock: '10',
      startTime: win.start,
      endTime: win.end,
      status: 1,
      syncRedis: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item: AdminSeckillItem) => {
    setEditing(item);
    setForm({
      productId: String(item.productId),
      seckillPrice: String(item.seckillPrice),
      seckillStock: String(item.mysqlStock),
      startTime: String(item.startTime).replace(' ', 'T').slice(0, 16),
      endTime: String(item.endTime).replace(' ', 'T').slice(0, 16),
      status: item.status,
      syncRedis: true,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateSeckill(editing.id, {
          seckillPrice: Number(form.seckillPrice),
          seckillStock: Number(form.seckillStock),
          startTime: form.startTime,
          endTime: form.endTime,
          status: Number(form.status),
          syncRedis: form.syncRedis,
        });
        toast.success(`限量场次 #${editing.id} 已更新`);
      } else {
        await adminApi.createSeckill({
          productId: Number(form.productId),
          seckillPrice: Number(form.seckillPrice),
          seckillStock: Number(form.seckillStock),
          startTime: form.startTime,
          endTime: form.endTime,
          status: Number(form.status),
          warmupNow: form.syncRedis,
        });
        toast.success('新限量发售场次已创建并预热');
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-seckill'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err: any) {
      toast.error(err?.message || '保存失败（同一商品不可重复挂载限量场次）');
    } finally {
      setSaving(false);
    }
  };

  const handleWarmup = async (id: number) => {
    try {
      const res = await adminApi.warmupSeckill(id);
      toast.success(`场次 #${id} Redis 库存已同步为 ${res.syncedStock}，本地售罄拦截已清除`);
      queryClient.invalidateQueries({ queryKey: ['admin-seckill'] });
    } catch (err: any) {
      toast.error(err?.message || '预热失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">LIMITED EDITION DROPS</p>
          <h1 className="mt-1 font-serif text-2xl font-normal text-ink">限量发售与缓存预热</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-sm bg-brand px-4 text-xs font-medium text-canvas hover:bg-brand-hover sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>新建限量场次</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-canvas">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-surface/50 text-muted">
              <th className="px-4 py-3 font-medium">场次 / 商品</th>
              <th className="px-4 py-3 font-medium">限量价 / 原价</th>
              <th className="px-4 py-3 font-medium">时间窗口</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">MySQL / Redis 库存</th>
              <th className="px-4 py-3 font-medium">已参团人数</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted">
                  加载中...
                </td>
              </tr>
            ) : (
              campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-surface/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={c.productImage} alt={c.productName} className="h-10 w-10 rounded-sm bg-surface object-cover" />
                      <div>
                        <p className="font-medium text-ink">{c.productName}</p>
                        <p className="text-[11px] text-muted">场次 #{c.id} · 商品 #{c.productId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <p className="font-medium text-brand">{formatPrice(c.seckillPrice)}</p>
                    <p className="text-[11px] text-muted line-through">{formatPrice(c.originalPrice)}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[11px] text-muted">
                    <p>起：{String(c.startTime).replace('T', ' ').slice(0, 16)}</p>
                    <p>止：{String(c.endTime).replace('T', ' ').slice(0, 16)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-sm border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink">
                      {c.phase}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <p className="text-ink">{c.mysqlStock} / {c.redisStock ?? '未预热'}</p>
                    {c.localSoldOut && <p className="text-[11px] text-amber-700">本地标记已售罄</p>}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink">{c.buyerCount}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleWarmup(c.id)}
                        className="inline-flex items-center gap-1 rounded-sm border border-brand/40 bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-brand hover:text-canvas"
                      >
                        <Flame className="h-3 w-3" />
                        <span>预热同步</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 rounded-sm border border-line px-2.5 py-1 text-[11px] text-ink hover:border-ink"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>编辑</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setModalOpen(false)} />
          <form onSubmit={handleSave} className="relative z-10 w-full max-w-md rounded-md border border-line bg-canvas p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-medium text-ink">{editing ? `编辑场次 #${editing.id}` : '创建限量发售场次'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-muted" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              {!editing && (
                <div>
                  <label className="block font-medium text-ink">关联商品 *</label>
                  <select
                    value={form.productId}
                    onChange={(e) => setForm({ ...form, productId: e.target.value })}
                    className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 focus:border-brand focus:outline-none"
                  >
                    <option value="">请选择商品</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.id} {p.name}（现价 {formatPrice(p.currentPrice)}）
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink">限量发售价 (¥) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.seckillPrice}
                    onChange={(e) => setForm({ ...form, seckillPrice: e.target.value })}
                    className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink">限量库存 *</label>
                  <input
                    type="number"
                    value={form.seckillStock}
                    onChange={(e) => setForm({ ...form, seckillStock: e.target.value })}
                    className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 tabular-nums focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-ink">开始时间</label>
                <input
                  type="datetime-local"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-ink">结束时间</label>
                <input
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={form.syncRedis}
                  onChange={(e) => setForm({ ...form, syncRedis: e.target.checked })}
                  className="accent-brand"
                />
                <span>保存后立即同步库存到 Redis 并清除本地售罄缓存</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-sm border border-line px-4 text-xs">
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand px-5 text-xs font-medium text-canvas hover:bg-brand-hover"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>保存场次</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
