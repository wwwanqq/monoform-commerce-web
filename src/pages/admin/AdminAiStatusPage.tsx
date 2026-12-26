import { useQuery } from '@tanstack/react-query';
import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { supportApi } from '../../api/client';

export function AdminAiStatusPage() {
  const { data: health, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-ai-health'],
    queryFn: () => supportApi.getHealth(),
  });

  const { data: metrics } = useQuery({
    queryKey: ['admin-ai-metrics'],
    queryFn: () => supportApi.getMetricsSummary(),
  });

  const buckets = metrics && typeof metrics === 'object' ? Object.entries(metrics) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between border-b border-line pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">AI CONCIERGE SERVICE</p>
          <h1 className="mt-1 font-serif text-2xl font-normal text-ink">智能客服服务运行状态</h1>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-canvas px-3 text-xs text-ink hover:border-ink"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>重新检测</span>
        </button>
      </div>

      {isLoading ? (
        <div className="h-36 animate-pulse rounded-md bg-surface" />
      ) : !health ? (
        <div className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-50 p-5 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4" />
          <span>暂时无法连接到智能客服服务（/api/support/healthz）</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-line bg-canvas p-5">
            <p className="text-xs text-muted">服务状态</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-medium text-brand">
              <CheckCircle2 className="h-4 w-4" />
              <span>运行正常</span>
            </p>
            <p className="mt-1 text-[11px] text-muted">版本 v{health.version}</p>
          </div>
          <div className="rounded-md border border-line bg-canvas p-5">
            <p className="text-xs text-muted">大模型通道</p>
            <p className="mt-2 text-lg font-medium text-ink">{health.llm_configured ? '已配置就绪' : '未配置'}</p>
            <p className="mt-1 text-[11px] text-muted">分层快慢模型路由</p>
          </div>
          <div className="rounded-md border border-line bg-canvas p-5">
            <p className="text-xs text-muted">知识库检索引擎</p>
            <p className="mt-2 text-lg font-medium text-ink">{health.vector_backend}</p>
            <p className="mt-1 text-[11px] text-muted">混合检索与重排</p>
          </div>
          <div className="rounded-md border border-line bg-canvas p-5">
            <p className="text-xs text-muted">链路追踪</p>
            <p className="mt-2 text-lg font-medium text-ink">{health.tracing ? '已开启' : '轻量模式'}</p>
            <p className="mt-1 text-[11px] text-muted">OpenTelemetry 遥测</p>
          </div>
        </div>
      )}

      <div className="rounded-md border border-line bg-canvas p-6">
        <h2 className="text-sm font-medium text-ink">会话响应延迟分桶统计</h2>
        {buckets.length === 0 ? (
          <p className="mt-4 text-xs text-muted">当前进程尚未记录对话请求，产生用户咨询后将自动展示延迟统计。</p>
        ) : (
          <pre className="mt-4 overflow-x-auto rounded-sm bg-surface p-4 text-[11px] tabular-nums text-ink">
            {JSON.stringify(metrics, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
