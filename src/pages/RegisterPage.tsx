import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const registerAndLogin = useAuthStore((s) => s.registerAndLogin);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().length < 3 || password.length < 6) {
      toast.error('用户名至少 3 个字符，密码至少 6 位');
      return;
    }
    setSubmitting(true);
    try {
      await registerAndLogin({
        username: username.trim(),
        password,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      toast.success('账户已创建并自动登录');
      navigate('/account', { replace: true });
    } catch (err: any) {
      toast.error(err?.message || '注册失败，请检查用户名或手机号是否已注册');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="editorial-container flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-md border border-line bg-canvas p-8 md:p-10">
        <p className="text-[11px] uppercase tracking-[0.2em] text-brand">CREATE ACCOUNT</p>
        <h1 className="mt-2 font-serif text-2xl font-normal text-ink">注册会员账户</h1>
        <p className="mt-2 text-xs text-muted">享受顺丰配送追踪、限量开售提醒与 2 年自营质保登记。</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink">用户名 *</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="3–20 位字母或数字"
              className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink">设置密码 *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 位字符"
              className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink">手机号（选填）</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="13800000000"
                className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink">电子邮箱（选填）</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.com"
                className="mt-1.5 h-10 w-full rounded-sm border border-line bg-canvas px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-brand text-sm font-medium text-canvas transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>注册并登录</span>
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-5 text-center text-xs text-muted">
          已有账户？{' '}
          <Link to="/login" className="font-medium text-brand hover:underline">
            直接登录
          </Link>
        </div>
      </div>
    </div>
  );
}
