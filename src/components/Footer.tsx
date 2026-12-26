import { Link } from 'react-router-dom';
import { useConciergeStore } from '../store/conciergeStore';

export function Footer() {
  const setConciergeOpen = useConciergeStore((s) => s.setOpen);

  return (
    <footer className="mt-24 border-t border-line bg-canvas">
      <div className="editorial-container py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-brand text-[11px] font-semibold text-canvas">
                M
              </span>
              <span className="text-sm font-semibold tracking-[0.22em] text-ink">MONOFORM</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              独立自营数码与桌面器物商店。每一件键盘、鼠标、声学设备与桌面物件，均经过长期实测与材质甄选，只为建立安静、精确、历久弥新的工作台。
            </p>
            <p className="mt-5 text-xs text-muted">工作室联络：studio@monoform.shop · 周一至周日 09:00–22:00</p>
          </div>

          <div className="md:col-span-2 md:col-start-6">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-ink">商品目录</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link to="/products?category=keyboard" className="hover:text-ink">机械键盘</Link></li>
              <li><Link to="/products?category=mouse" className="hover:text-ink">精密鼠标</Link></li>
              <li><Link to="/products?category=audio" className="hover:text-ink">声学音频</Link></li>
              <li><Link to="/products?category=desk" className="hover:text-ink">桌面效率</Link></li>
              <li><Link to="/products?category=accessory" className="hover:text-ink">周边配件</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-ink">探索与服务</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li><Link to="/setups" className="hover:text-ink">桌搭灵感</Link></li>
              <li><Link to="/products?onlyNew=true" className="hover:text-ink">本季新品</Link></li>
              <li><Link to="/orders" className="hover:text-ink">订单与配送查询</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => setConciergeOpen(true)}
                  className="hover:text-ink"
                >
                  智能客服与售后申请
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-medium uppercase tracking-[0.14em] text-ink">履约与保障</h4>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted">
              <li>满 ¥299 顺丰陆运/空运包邮，48 小时内发出</li>
              <li>7 天无理由退货，未拆封或完好退回原路退款</li>
              <li>核心硬件 2 年自营质保，专人独立售后审核</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MONOFORM Studio. Crafted for calm, precise workspaces.</p>
          <div className="flex items-center gap-6">
            <Link to="/support" className="hover:text-ink">售后政策说明</Link>
            <Link to="/account" className="hover:text-ink">账户与订阅</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
