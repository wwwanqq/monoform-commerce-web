import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Send, Loader2, ShieldAlert, CheckCircle2, RotateCcw, ChevronDown, ChevronUp, Maximize2 } from 'lucide-react';
import { toast } from 'sonner';
import { orderApi, supportApi } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useConciergeStore } from '../store/conciergeStore';
import type { OrderDTO } from '../types/commerce';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  streaming?: boolean;
}

export interface PendingApproval {
  order_id?: string;
  amount?: number | string;
  reason?: string;
  action?: string;
  [k: string]: any;
}

const SESSION_STORAGE_KEY = 'monoform_concierge_session_v1';
const MESSAGES_STORAGE_KEY = 'monoform_concierge_messages_v1';

const QUICK_PROMPTS = [
  '7天无理由退货和质保政策是什么？',
  '限量发售商品多久内未支付会自动取消？',
  '帮我查询最近的订单状态',
];

export function ConciergePanel({ embedded = false }: { embedded?: boolean }) {
  const token = useAuthStore((s) => s.token);
  const { prefillMessage, consumePrefill, setOpen } = useConciergeStore();

  const [sessionId, setSessionId] = useState<string | null>(() => localStorage.getItem(SESSION_STORAGE_KEY));
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(MESSAGES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null);
  const [resuming, setResuming] = useState(false);
  const [recentOrders, setRecentOrders] = useState<OrderDTO[]>([]);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {}
  }, [messages]);

  useEffect(() => {
    if (sessionId) {
      localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    }
  }, [sessionId]);

  // Recover persistent HITL checkpoint after page reload
  useEffect(() => {
    if (!token || !sessionId) return;
    supportApi
      .getSessionState(sessionId)
      .then((state) => {
        if (state?.interrupted && state.pending_approval) {
          setPendingApproval(state.pending_approval);
        } else {
          setPendingApproval(null);
        }
      })
      .catch(() => {});
  }, [token, sessionId]);

  // Load recent buyer orders for quick selection
  useEffect(() => {
    if (!token) return;
    orderApi
      .getOrderListCursor({ pageSize: 5 })
      .then(setRecentOrders)
      .catch(() => {});
  }, [token]);

  // Consume external prompt trigger (e.g. from Orders page)
  useEffect(() => {
    if (prefillMessage) {
      const text = consumePrefill();
      if (text) setInput(text);
    }
  }, [prefillMessage, consumePrefill]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pendingApproval]);

  const handleReset = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(MESSAGES_STORAGE_KEY);
    setSessionId(null);
    setMessages([]);
    setPendingApproval(null);
  };

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending || !token) return;
    setInput('');
    setSending(true);

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', content };
    const assistantId = `a_${Date.now()}`;
    setMessages((prev) => [...prev, userMsg, { id: assistantId, role: 'assistant', content: '', streaming: true }]);

    try {
      await supportApi.streamChat({ message: content, session_id: sessionId || undefined }, (ev) => {
        const d = ev.data;
        if (d && typeof d === 'object' && d.session_id) {
          setSessionId(d.session_id);
        }
        if (ev.event === 'token' || ev.event === 'chunk') {
          const piece = typeof d === 'string' ? d : d?.content || d?.token || '';
          if (piece) {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + piece } : m))
            );
          }
        } else if (ev.event === 'interrupt' || ev.event === 'approval_required') {
          const payload = d?.pending_approval || d;
          setPendingApproval(payload);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: m.content || '您的售后申请已准备就绪，请在下方核对信息并确认提交。',
                    streaming: false,
                  }
                : m
            )
          );
        } else if (ev.event === 'done' || ev.event === 'final') {
          const finalText = typeof d === 'object' ? d?.answer || d?.content || d?.reply : undefined;
          const citations = typeof d === 'object' && Array.isArray(d?.citations) ? d.citations : undefined;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: finalText || m.content || '已完成处理。',
                    citations: citations && citations.length > 0 ? citations : m.citations,
                    streaming: false,
                  }
                : m
            )
          );
        } else if (ev.event === 'error') {
          const errText = typeof d === 'object' ? d?.detail || d?.message : String(d);
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: errText || '服务暂时不可用', streaming: false } : m))
          );
        }
      });
    } catch (err: any) {
      toast.error(err?.message || '发送失败');
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: err?.message || '暂时无法连接到客服服务，请稍后重试。', streaming: false } : m
        )
      );
    } finally {
      setSending(false);
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)));
    }
  };

  const handleResume = async (approved: boolean) => {
    if (!sessionId || resuming) return;
    setResuming(true);
    const assistantId = `r_${Date.now()}`;
    setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', content: '', streaming: true }]);
    try {
      await supportApi.streamResume(
        {
          session_id: sessionId,
          approved,
          comment: approved ? '用户已核对并确认提交售后申请' : '用户取消此次申请',
        },
        (ev) => {
          const d = ev.data;
          if (ev.event === 'token' || ev.event === 'chunk') {
            const piece = typeof d === 'string' ? d : d?.content || d?.token || '';
            if (piece) {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + piece } : m))
              );
            }
          } else if (ev.event === 'done' || ev.event === 'final') {
            const finalText = typeof d === 'object' ? d?.answer || d?.content || d?.reply : undefined;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: finalText || m.content || '操作已完成。', streaming: false } : m
              )
            );
          }
        }
      );
      setPendingApproval(null);
      if (approved) {
        toast.success('售后申请已提交，独立售后专员将尽快审核');
      } else {
        toast.info('已取消本次申请');
      }
    } catch (err: any) {
      toast.error(err?.message || '确认失败');
    } finally {
      setResuming(false);
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)));
    }
  };

  if (!token) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-8 text-center">
        <p className="text-sm font-medium text-ink">登录后使用品牌顾问与售后服务</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          可查询个人订单履约进度、核验售后政策条款或发起退款申请。
        </p>
        <Link
          to="/login?redirect=/support"
          onClick={() => setOpen(false)}
          className="mt-6 rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas hover:bg-brand-hover"
        >
          立即登录
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header inside panel */}
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <div>
          <p className="text-sm font-medium text-ink">MONOFORM 品牌顾问</p>
          <p className="text-[11px] text-muted">选品咨询 · 订单追踪 · 售后政策与退款受理</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleReset}
            title="开启新对话"
            className="rounded-sm p-1.5 text-muted hover:bg-surface hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          {!embedded && (
            <>
              <Link
                to="/support"
                onClick={() => setOpen(false)}
                title="全屏模式"
                className="rounded-sm p-1.5 text-muted hover:bg-surface hover:text-ink"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="关闭客服"
                className="rounded-sm p-1.5 text-muted hover:bg-surface hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Quick orders bar */}
      {recentOrders.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto border-b border-line bg-surface/50 px-5 py-2">
          <span className="shrink-0 text-[11px] text-muted">快捷关联订单：</span>
          {recentOrders.map((ord) => (
            <button
              key={ord.orderNo}
              type="button"
              onClick={() =>
                setInput(
                  ord.orderStatus === 1
                    ? `请帮我为订单 ${ord.orderNo} 申请售后退款，原因是尺寸/手感和桌面不匹配`
                    : `帮我查询订单 ${ord.orderNo} 的当前状态`
                )
              }
              className="shrink-0 rounded-sm border border-line bg-canvas px-2.5 py-1 text-[11px] text-ink transition-colors hover:border-brand hover:text-brand"
            >
              {ord.orderNo}
            </button>
          ))}
        </div>
      )}

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {messages.length === 0 && (
          <div className="space-y-4 py-4">
            <p className="text-sm leading-relaxed text-ink">
              您好，请问有什么可以帮您？您可以直接询问退换货与质保细则，或输入订单号查询与申请售后。
            </p>
            <div className="flex flex-col gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-md border border-line bg-canvas px-3.5 py-2.5 text-left text-xs text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] rounded-md px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-brand text-canvas'
                  : 'border border-line bg-surface/70 text-ink'
              }`}
            >
              {msg.content || (msg.streaming ? '正在为您查询...' : '')}
              {msg.streaming && <span className="ml-1 inline-block h-3 w-1 animate-pulse bg-brand align-middle" />}
            </div>

            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-1.5 max-w-[88%]">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedCitations((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink"
                >
                  <span>参考政策来源 ({msg.citations.length})</span>
                  {expandedCitations[msg.id] ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
                {expandedCitations[msg.id] && (
                  <ul className="mt-1 space-y-1 rounded-sm border border-line bg-canvas p-2 text-[11px] text-muted">
                    {msg.citations.map((c, idx) => (
                      <li key={idx}>· {c}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Persistent HITL Confirmation Card */}
        {pendingApproval && (
          <div className="rounded-md border border-brand/40 bg-brand-soft/60 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div className="flex-1">
                <p className="text-xs font-medium text-ink">请确认提交售后退款申请</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  确认后申请将进入独立售后专员审核队列，审核通过后按原支付路径全额退回。
                </p>
                <div className="mt-2.5 space-y-1 rounded-sm border border-line bg-canvas p-2.5 text-xs">
                  {pendingApproval.order_id && (
                    <div className="flex justify-between">
                      <span className="text-muted">订单编号</span>
                      <span className="font-medium tabular-nums text-ink">{pendingApproval.order_id}</span>
                    </div>
                  )}
                  {pendingApproval.amount !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-muted">退款金额</span>
                      <span className="font-medium tabular-nums text-ink">¥{pendingApproval.amount}</span>
                    </div>
                  )}
                  {pendingApproval.reason && (
                    <div className="flex justify-between gap-4">
                      <span className="shrink-0 text-muted">申请原因</span>
                      <span className="text-right text-ink">{pendingApproval.reason}</span>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={resuming}
                    onClick={() => handleResume(true)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm bg-brand px-3 py-2 text-xs font-medium text-canvas hover:bg-brand-hover disabled:opacity-60"
                  >
                    {resuming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>确认提交申请</span>
                  </button>
                  <button
                    type="button"
                    disabled={resuming}
                    onClick={() => handleResume(false)}
                    className="rounded-sm border border-line bg-canvas px-3 py-2 text-xs text-ink hover:bg-surface disabled:opacity-60"
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t border-line bg-canvas p-4"
      >
        <div className="flex items-center gap-2 rounded-sm border border-line bg-surface/50 px-3 py-2 focus-within:border-brand">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending || Boolean(pendingApproval)}
            placeholder={pendingApproval ? '请先完成上方申请确认...' : '输入问题或订单号...'}
            className="w-full bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || Boolean(pendingApproval)}
            aria-label="发送消息"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-brand text-canvas transition-colors hover:bg-brand-hover disabled:opacity-40"
          >
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ConciergeDrawer() {
  const { open, setOpen } = useConciergeStore();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  return (
    <div
      className={`fixed inset-0 z-50 transition-visibility ${
        open ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
      aria-hidden={!open}
    >
      <div
        className={`drawer-backdrop fixed inset-0 bg-ink/30 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setOpen(false)}
      />
      <aside
        className={`drawer-panel fixed right-0 top-0 h-full w-full max-w-[440px] border-l border-line bg-canvas ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="在线品牌顾问"
      >
        <ConciergePanel />
      </aside>
    </div>
  );
}
