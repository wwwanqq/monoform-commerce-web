import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, isStaffUser } from '../store/authStore';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error('请输入用户名与密码');
      return;
    }
    setSubmitting(true);
    try {
      await login(username, password);
      const scopes = useAuthStore.getState().scopes;
      toast.success('欢迎回来');
      if (redirect) {
        navigate(redirect, { replace: true });
      } else if (isStaffUser(scopes)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/account', { replace: true });
      }
    } catch (err: any) {
      toast.error(err?.message || '用户名或密码不正确');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="editorial-container flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-md border border-line bg-canvas p-8 md:p-10">
        <p className="text-[11px] uppercase tracking-[0.2em] text-brand">MONOFORM ACCOUNT</p>
        <h1 className="mt-2 font-serif text-2xl font-normal text-ink">登录账户</h1>
        <p className="mt-2 text-xs text-muted">管理您的订单、开售提醒与售后服务。</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink">用户名</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="输入用户名"
              className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="输入登录密码"
              className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium text-canvas transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>登录</span>
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-5 text-center text-xs text-muted">
          还没有 MONOFORM 账户？{' '}
          <Link to="/register" className="font-medium text-brand hover:underline">
            创建新账户
          </Link>
        </div>
      </div>
    </div>
  );
}
