import { useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { toast } from 'sonner';
import { orderApi, supportApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import type { NotificationItem } from '../types/commerce';

export function NotificationPopover() {
  const token = useAuthStore((s) => s.token);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) {
      setItems([]);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    orderApi
      .getNotifications()
      .then((list) => {
        if (!cancelled) setItems(list);
      })
      .catch(() => {});

    // Real-time SSE notification stream from support-agent
    supportApi
      .streamNotifications((incoming) => {
        setItems((prev) => {
          if (prev.some((x) => x.id === incoming.id)) return prev;
          toast.info(incoming.content, { description: 'MONOFORM 到货与开售通知' });
          return [incoming, ...prev];
        });
      }, controller.signal)
      .catch(() => {});

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!token) return null;

  const markRead = async (id: number) => {
    try {
      await orderApi.markNotificationRead(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      toast.error('标记已读失败');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="消息通知"
        className="relative flex h-9 w-9 items-center justify-center rounded-sm text-ink transition-colors hover:bg-surface"
      >
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
        {items.length > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-md border border-line bg-canvas p-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <span className="text-xs font-medium tracking-wide text-ink">通知中心</span>
            <span className="text-[11px] text-muted">{items.length} 条未读</span>
          </div>
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">暂无新的开售或补货提醒</p>
          ) : (
            <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-ink">{item.content}</p>
                    <p className="mt-1 text-[11px] tabular-nums text-muted">
                      {item.created?.replace('T', ' ').slice(0, 16)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markRead(item.id)}
                    title="标为已读"
                    className="mt-0.5 rounded-sm p-1 text-muted transition-colors hover:bg-surface hover:text-brand"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
