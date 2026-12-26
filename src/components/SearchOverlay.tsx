import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { storeApi } from '../api/client';
import type { CatalogProduct } from '../types/commerce';
import { formatPrice } from './ProductCard';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED = ['机械键盘', '镁合金鼠标', '降噪耳机', '屏幕挂灯', '羊毛毡桌垫', '雷电4'];

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const items = await storeApi.getCatalog({ keyword: trimmed });
        setResults(items.slice(0, 6));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    onClose();
    navigate(trimmed ? `/products?keyword=${encodeURIComponent(trimmed)}` : '/products');
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      <div
        className="drawer-backdrop fixed inset-0 bg-ink/35"
        onClick={onClose}
      />
      <div className="relative z-10 border-b border-line bg-canvas">
        <div className="editorial-container py-6 md:py-8">
          <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-ink pb-3">
            <Search className="h-5 w-5 text-muted" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索硬件、轴体、连接方式或桌搭配件..."
              className="w-full bg-transparent text-base text-ink placeholder:text-muted focus:outline-none md:text-lg"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs text-muted hover:text-ink"
              >
                清除
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭搜索"
              className="rounded-sm p-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </form>

          {!query.trim() ? (
            <div className="mt-5">
              <p className="text-xs tracking-wider text-muted">热门检索</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-sm border border-line bg-canvas px-3 py-1.5 text-xs text-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted">
                  {loading ? '检索中...' : `找到 ${results.length} 件相关商品`}
                </p>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  查看全部筛选结果
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {results.length > 0 ? (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(`/products/${item.id}`);
                      }}
                      className="flex items-center gap-3.5 rounded-md border border-line bg-canvas p-2.5 text-left transition-colors hover:border-ink/40"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-sm bg-surface object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                        <p className="truncate text-xs text-muted">{item.keySpec}</p>
                        <p className="mt-1 text-xs font-medium tabular-nums text-ink">
                          {formatPrice(item.effectivePrice)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                !loading && (
                  <p className="py-6 text-sm text-muted">未找到与“{query}”匹配的商品，可尝试搜索品牌或品类。</p>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
