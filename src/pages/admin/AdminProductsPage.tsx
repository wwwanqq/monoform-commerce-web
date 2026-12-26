import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Search, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/client';
import { formatPrice } from '../../components/ProductCard';
import type { CatalogProduct } from '../../types/commerce';

const CATEGORIES = [
  { key: 'keyboard', name: '机械键盘' },
  { key: 'mouse', name: '精密鼠标' },
  { key: 'audio', name: '声学音频' },
  { key: 'desk', name: '桌面效率' },
  { key: 'accessory', name: '周边配件' },
];

const EMPTY_FORM = {
  id: null as number | null,
  name: '',
  brand: 'MONOFORM',
  categoryKey: 'keyboard',
  categoryName: '机械键盘',
  subtitle: '',
  keySpec: '',
  description: '',
  originalPrice: '999',
  currentPrice: '899',
  stock: '50',
  imageUrl: '/images/products/mono-75-keyboard.png',
  switchType: '线性静音轴',
  connectivity: '蓝牙/2.4G/有线三模',
  colorway: '陨石黑',
  warrantyNote: '7天无理由退货 · 2年自营质保 · 顺丰包邮',
  isNew: true,
  isFeatured: false,
  isFlagshipDark: false,
  status: 1,
};

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products', keyword],
    queryFn: () => adminApi.listProducts(keyword || undefined),
  });

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: CatalogProduct) => {
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand || 'MONOFORM',
      categoryKey: p.categoryKey || 'accessory',
      categoryName: p.categoryName || '桌搭配件',
      subtitle: p.subtitle || '',
      keySpec: p.keySpec || '',
      description: p.description || '',
      originalPrice: String(p.originalPrice),
      currentPrice: String(p.currentPrice),
      stock: String(p.stock),
      imageUrl: p.imageUrl || '/images/products/mono-75-keyboard.png',
      switchType: p.switchType || '无',
      connectivity: p.connectivity || 'USB-C',
      colorway: p.colorway || '陨石黑',
      warrantyNote: p.warrantyNote || '7天无理由退货 · 2年自营质保',
      isNew: Boolean(p.isNew),
      isFeatured: Boolean(p.isFeatured),
      isFlagshipDark: Boolean(p.isFlagshipDark),
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('请输入商品名称');
      return;
    }
    setSaving(true);
    try {
      const cat = CATEGORIES.find((c) => c.key === form.categoryKey);
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim() || 'MONOFORM',
        categoryKey: form.categoryKey,
        categoryName: cat?.name || form.categoryName,
        subtitle: form.subtitle.trim(),
        keySpec: form.keySpec.trim(),
        description: form.description.trim(),
        originalPrice: Number(form.originalPrice),
        currentPrice: Number(form.currentPrice),
        stock: Number(form.stock),
        imageUrl: form.imageUrl.trim(),
        gallery: [form.imageUrl.trim()],
        switchType: form.switchType.trim() || '无',
        connectivity: form.connectivity.trim() || '无源器物',
        colorway: form.colorway.trim() || '陨石黑',
        warrantyNote: form.warrantyNote.trim(),
        isNew: form.isNew,
        isFeatured: form.isFeatured,
        isFlagshipDark: form.isFlagshipDark,
        status: form.status,
      };
      if (form.id) {
        await adminApi.updateProduct(form.id, payload);
        toast.success('商品已更新并刷新缓存');
      } else {
        await adminApi.createProduct(payload);
        toast.success('新商品已发布上架');
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['store-catalog'] });
    } catch (err: any) {
      toast.error(err?.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (p: CatalogProduct) => {
    const nextStatus = p.status === 1 ? 0 : 1;
    try {
      await adminApi.updateProductStatus(p.id, nextStatus);
      toast.success(nextStatus === 1 ? '商品已上架' : '商品已下架');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err: any) {
      toast.error(err?.message || '状态更新失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">CATALOG MANAGEMENT</p>
          <h1 className="mt-1 font-serif text-2xl font-normal text-ink">商品目录管理</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-sm bg-brand px-4 text-xs font-medium text-canvas hover:bg-brand-hover sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>新增商品</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2 rounded-sm border border-line bg-canvas px-3 py-2 sm:max-w-sm">
        <Search className="h-4 w-4 text-muted" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索商品名称、品牌或规格..."
          className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-md border border-line bg-canvas">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-surface/50 text-muted">
              <th className="px-4 py-3 font-medium">商品</th>
              <th className="px-4 py-3 font-medium">分类 / 品牌</th>
              <th className="px-4 py-3 font-medium">规格特性</th>
              <th className="px-4 py-3 font-medium">售价</th>
              <th className="px-4 py-3 font-medium">库存</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted">
                  加载商品中...
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-surface/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-10 w-10 shrink-0 rounded-sm bg-surface object-cover"
                      />
                      <div>
                        <p className="font-medium text-ink">{p.name}</p>
                        <p className="text-[11px] text-muted">ID #{p.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <p className="text-ink">{p.categoryName}</p>
                    <p className="text-[11px]">{p.brand}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <p className="max-w-[200px] truncate">{p.keySpec}</p>
                    <p className="text-[11px]">{p.colorway} · {p.connectivity}</p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <p className="font-medium text-ink">{formatPrice(p.currentPrice)}</p>
                    {p.originalPrice > p.currentPrice && (
                      <p className="text-[11px] text-muted line-through">{formatPrice(p.originalPrice)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    <span className={p.stock <= 10 ? 'font-medium text-amber-700' : 'text-ink'}>{p.stock}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[11px] ${
                        p.status === 1
                          ? 'border-brand/30 bg-brand-soft text-brand'
                          : 'border-line bg-surface text-muted'
                      }`}
                    >
                      {p.status === 1 ? '上架中' : '已下架'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex items-center gap-1 rounded-sm border border-line px-2.5 py-1 text-[11px] text-ink hover:border-brand hover:text-brand"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>编辑</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        className="rounded-sm border border-line px-2.5 py-1 text-[11px] text-muted hover:border-ink hover:text-ink"
                      >
                        {p.status === 1 ? '下架' : '上架'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-line bg-canvas p-6"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-medium text-ink">{form.id ? `编辑商品 #${form.id}` : '新增自营商品'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-muted" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink">商品名称 *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">品牌</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">商品分类</label>
                <select
                  value={form.categoryKey}
                  onChange={(e) => setForm({ ...form, categoryKey: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">现价 (¥) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.currentPrice}
                  onChange={(e) => setForm({ ...form, currentPrice: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">原价 (¥)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">现货库存 *</label>
                <input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs tabular-nums focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">配色</label>
                <input
                  value={form.colorway}
                  onChange={(e) => setForm({ ...form, colorway: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">轴体（键盘填写，否则填“无”）</label>
                <input
                  value={form.switchType}
                  onChange={(e) => setForm({ ...form, switchType: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink">连接方式</label>
                <input
                  value={form.connectivity}
                  onChange={(e) => setForm({ ...form, connectivity: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink">主图路径 / URL</label>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="h-9 flex-1 rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                  />
                  {form.imageUrl && (
                    <img src={form.imageUrl} alt="预览" className="h-9 w-9 rounded-sm bg-surface object-cover" />
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink">卡片关键规格短语</label>
                <input
                  value={form.keySpec}
                  onChange={(e) => setForm({ ...form, keySpec: e.target.value })}
                  placeholder="例如：75% CNC 铝坨坨 · 线性静音轴 · 三模"
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink">副标题</label>
                <input
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="mt-1 h-9 w-full rounded-sm border border-line bg-canvas px-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink">详细描述</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-line bg-canvas p-2.5 text-xs focus:border-brand focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-5 sm:col-span-2">
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} className="accent-brand" />
                  <span>标记为新品</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-brand" />
                  <span>首页精选展示</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={form.isFlagshipDark} onChange={(e) => setForm({ ...form, isFlagshipDark: e.target.checked })} className="accent-brand" />
                  <span>启用旗舰深色材质展区</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-sm border border-line px-4 text-xs text-ink hover:bg-surface"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand px-5 text-xs font-medium text-canvas hover:bg-brand-hover disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>保存并发布</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
