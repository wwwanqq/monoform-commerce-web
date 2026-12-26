import { Link, NavLink, Outlet, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Flame,
  ShoppingBag,
  ClipboardCheck,
  ShieldAlert,
  Activity,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import { useAuthStore, hasScope, isStaffUser } from '../../store/authStore';

export function AdminLayout() {
  const { token, user, scopes, logout } = useAuthStore();

  if (!token) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (!isStaffUser(scopes)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">ACCESS RESTRICTED</p>
        <h1 className="mt-2 font-serif text-2xl text-ink">当前账户无管理后台访问权限</h1>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-muted">
          管理后台仅对已授权的售后审核专员（refund:write）与运营管理员（activity:manage）开放。
        </p>
        <Link
          to="/"
          className="mt-6 rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas hover:bg-brand-hover"
        >
          返回商城首页
        </Link>
      </div>
    );
  }

  const isAdmin = hasScope(scopes, 'activity:manage');
  const isReviewer = hasScope(scopes, 'refund:write');

  const navItems = [
    { to: '/admin', label: '经营概览', icon: LayoutDashboard, end: true, show: true },
    { to: '/admin/after-sales', label: '售后审核台', icon: ClipboardCheck, show: isReviewer },
    { to: '/admin/products', label: '商品目录管理', icon: Package, show: isAdmin },
    { to: '/admin/seckill', label: '限量发售场次', icon: Flame, show: isAdmin },
    { to: '/admin/orders', label: '全站订单', icon: ShoppingBag, show: isAdmin },
    { to: '/admin/risk', label: '风控与补偿账本', icon: ShieldAlert, show: isAdmin },
    { to: '/admin/ai-status', label: '智能客服状态', icon: Activity, show: true },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-canvas lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-6">
          <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-brand text-[11px] font-semibold text-canvas">
            M
          </span>
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-ink">MONOFORM</p>
            <p className="text-[10px] text-muted">OPERATIONS CONSOLE</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-brand text-canvas'
                      : 'text-muted hover:bg-surface hover:text-ink'
                  }`
                }
              >
                <Icon className="h-4 w-4" strokeWidth={1.7} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-line p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-xs font-medium text-ink">{user?.username}</p>
            <p className="mt-0.5 text-[11px] text-muted">
              {isAdmin ? '超级运营管理员' : '独立售后审核专员'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-sm border border-line px-3 py-1.5 text-xs text-ink hover:bg-surface"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回商城前台</span>
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex items-center gap-2 rounded-sm px-3 py-1.5 text-left text-xs text-muted hover:bg-surface hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>退出登录</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Admin Header */}
        <header className="flex items-center justify-between border-b border-line bg-canvas px-4 py-3 lg:hidden">
          <Link to="/admin" className="text-xs font-semibold tracking-[0.18em] text-ink">
            MONOFORM ADMIN
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/" className="text-brand hover:underline">
              返回商城
            </Link>
          </div>
        </header>

        {/* Mobile quick nav */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-line bg-surface/50 px-4 py-2 lg:hidden">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `shrink-0 rounded-sm px-3 py-1 text-xs ${
                  isActive ? 'bg-brand text-canvas' : 'border border-line bg-canvas text-muted'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="flex-1 p-5 md:p-8 lg:p-10">
          <div className="mx-auto max-w-[1200px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
