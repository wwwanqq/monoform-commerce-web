import { ShieldCheck, Truck, Clock } from 'lucide-react';
import { ConciergePanel } from '../components/ConciergeDrawer';

export function SupportPage() {
  return (
    <div className="editorial-container py-10 md:py-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-brand">CLIENT CONCIERGE</p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-ink">品牌顾问与售后服务</h1>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            为您提供全天候硬件选品咨询、订单状态查询、官方售后政策核验与退款受理。退款申请将由独立售后专员复核执行。
          </p>

          <div className="mt-8 space-y-4">
            <div className="rounded-md border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-ink">
                <Truck className="h-4 w-4 text-brand" />
                <span>配送与发货时效</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                每日 16:00 前付款的现货订单当日顺丰发出，满 ¥299 包邮。
              </p>
            </div>
            <div className="rounded-md border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 text-brand" />
                <span>退换与自营质保</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                7 天无理由退货，核心键鼠与声学设备享 2 年自营质保，原路退款自动入账。
              </p>
            </div>
            <div className="rounded-md border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-ink">
                <Clock className="h-4 w-4 text-brand" />
                <span>人工专员复核时间</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                每日 09:00–22:00 专人审核售后退款工单，通常 2 小时内完成处理。
              </p>
            </div>
          </div>
        </div>

        <div className="h-[680px] overflow-hidden rounded-md border border-line bg-canvas lg:col-span-8">
          <ConciergePanel embedded />
        </div>
      </div>
    </div>
  );
}
