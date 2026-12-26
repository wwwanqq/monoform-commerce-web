import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, X, ShieldCheck, MessageSquare } from 'lucide-react';
import { useAuthStore, isStaffUser } from '../store/authStore';
import { useBagStore } from '../store/bagStore';
import { useConciergeStore } from '../store/conciergeStore';
import { SearchOverlay } from './SearchOverlay';
import { NotificationPopover } from './NotificationPopover';

const NAV_LINKS = [
  { to: '/products', label: '全部器物' },
  { to: '/products?category=keyboard', label: '机械键盘' },
  { to: '/products?category=mouse', label: '精密鼠标' },
  { to: '/products?category=audio', label: '声学音频' },
  { to: '/products?onlyNew=true', label: '新品' },
  { to: '/setups', label: '桌搭灵感' },
];

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, scopes } = useAuthStore();
  const bagItems = useBagStore((s) => s.items);
  const setBagOpen = useBagStore((s) => s.setOpen);
  const setConciergeOpen = useConciergeStore((s) => s.setOpen);

  const bagCount = bagItems.reduce((sum, i) => sum + i.quantity, 0);
  const staff = isStaffUser(scopes);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-[2px]">
        <div className="editorial-container flex h-16 items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-brand text-[11px] font-semibold tracking-tight text-canvas">
                M
              </span>
              <span className="text-sm font-semibold tracking-[0.22em]">MONOFORM</span>
            </Link>

            {/* Desktop primary nav */}
            <nav className="hidden items-center gap-6 lg:flex" aria-label="主导航">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.label}
                  to={link.to}
                  className="text-[13px] text-muted transition-colors duration-180 hover:text-ink"
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 md:gap-2">
            {staff && (
              <Link
                to="/admin"
                className="mr-1 hidden items-center gap-1.5 rounded-sm border border-brand/30 bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand transition-colors hover:bg-brand hover:text-canvas sm:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>管理后台</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="搜索商品"
              className="flex h-9 w-9 items-center justify-center rounded-sm text-ink transition-colors hover:bg-surface"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => setConciergeOpen(true)}
              aria-label="在线顾问"
              title="品牌顾问与售后"
              className="hidden h-9 w-9 items-center justify-center rounded-sm text-ink transition-colors hover:bg-surface sm:flex"
            >
              <MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </button>

            <NotificationPopover />

            <Link
              to={user ? '/account' : '/login'}
              aria-label="个人中心"
              className="flex h-9 items-center gap-1.5 rounded-sm px-2 text-ink transition-colors hover:bg-surface"
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {user && (
                <span className="hidden max-w-[84px] truncate text-xs text-muted xl:inline">
                  {user.username}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label="打开购物袋"
              className="relative flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-ink transition-colors hover:bg-surface"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.7} />
              <span className="text-xs font-medium tabular-nums">{bagCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="展开菜单"
              className="flex h-9 w-9 items-center justify-center rounded-sm text-ink hover:bg-surface lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-line bg-canvas px-5 py-4 lg:hidden">
            <nav className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 text-sm text-ink"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-sm text-muted"
              >
                我的订单
              </Link>
              <Link
                to="/support"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-sm text-muted"
              >
                在线顾问与售后
              </Link>
              {staff && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 text-sm font-medium text-brand"
                >
                  管理后台
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
