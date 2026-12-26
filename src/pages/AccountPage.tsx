import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, Bell, MessageSquare, ShieldCheck, LogOut, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, isStaffUser } from '../store/authStore';
import { orderApi } from '../api/client';

export function AccountPage() {
  const { user, token, scopes, logout } = useAuthStore();
  const navigate = useNavigate();

  const { data: subscriptions = [], refetch: refetchSubs } = useQuery({
    queryKey: ['account-subscriptions', token],
    queryFn: () => orderApi.getSubscriptions(),
    enabled: Boolean(token),
  });

  if (!token || !user) {
    return (
      <div className="editorial-container py-24 text-center">
        <p className="text-sm text-ink">请先登录您的 MONOFORM 账户</p>
        <Link
          to="/login?redirect=/account"
          className="mt-5 inline-block rounded-sm bg-brand px-5 py-2.5 text-xs font-medium text-canvas"
        >
          前往登录
        </Link>
      </div>
    );
  }

  const staff = isStaffUser(scopes);

  const handleLogout = async () => {
    await logout();
    toast.success('已安全退出登录');
    navigate('/');
  };

  const cancelSub = async (activityId: string) => {
    try {
      await orderApi.setSubscription(Number(activityId), false, false);
      await refetchSubs();
      toast.success('已取消该场提醒');
    } catch {
      toast.error('取消提醒失败');
    }
  };

  return (
    <div className="editorial-container py-12 md:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">ACCOUNT</p>
          <h1 className="mt-2 font-serif text-3xl font-normal text-ink">{user.username}</h1>
          <p className="mt-1 text-xs text-muted">
            {user.email || '未绑定邮箱'} · {user.phone || '未绑定手机号'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-sm border border-line px-4 text-xs text-ink hover:border-ink sm:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>退出登录</span>
        </button>
      </div>

      {/* Quick Action Cards */}
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/orders"
          className="group flex flex-col justify-between rounded-md border border-line bg-canvas p-6 transition-colors hover:border-brand"
        >
          <Package className="h-5 w-5 text-brand" strokeWidth={1.6} />
          <div className="mt-6 flex items-end justify-between">
            <div>
              <h2 className="text-sm font-medium text-ink">我的订单与售后</h2>
              <p className="mt-1 text-xs text-muted">支付待付款订单、查看物流与提交售后</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
          </div>
        </Link>

        <Link
          to="/support"
          className="group flex flex-col justify-between rounded-md border border-line bg-canvas p-6 transition-colors hover:border-brand"
        >
          <MessageSquare className="h-5 w-5 text-brand" strokeWidth={1.6} />
          <div className="mt-6 flex items-end justify-between">
            <div>
              <h2 className="text-sm font-medium text-ink">品牌顾问与客服</h2>
              <p className="mt-1 text-xs text-muted">咨询选品、退换货条款或跟进退款申请</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
          </div>
        </Link>

        {staff && (
          <Link
            to="/admin"
            className="group flex flex-col justify-between rounded-md border border-brand/40 bg-brand-soft/50 p-6 transition-colors hover:bg-brand-soft"
          >
            <ShieldCheck className="h-5 w-5 text-brand" strokeWidth={1.6} />
            <div className="mt-6 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-medium text-brand">进入运营管理后台</h2>
                <p className="mt-1 text-xs text-muted">商品、限量发售、全站订单与售后审核</p>
              </div>
              <ArrowRight className="h-4 w-4 text-brand transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        )}
      </div>

      {/* Active Subscriptions */}
      <section className="mt-12">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-medium text-ink">我的开售与补货提醒 ({subscriptions.length})</h2>
        </div>

        {subscriptions.length === 0 ? (
          <p className="mt-4 rounded-md border border-line bg-surface/40 p-6 text-xs text-muted">
            暂无已订阅的限量场次提醒。您可在即将开售或暂缺的商品详情页开启提醒。
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line rounded-md border border-line bg-canvas">
            {subscriptions.map((sub) => (
              <div key={sub.activityId} className="flex items-center justify-between px-5 py-3.5 text-xs">
                <div>
                  <span className="font-medium text-ink">限量场次 #{sub.activityId}</span>
                  <span className="ml-3 text-muted">
                    {[sub.on_start ? '开售提醒' : null, sub.restock ? '补货提醒' : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => cancelSub(sub.activityId)}
                  className="text-muted hover:text-ink"
                >
                  取消提醒
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
