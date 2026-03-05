import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { BarChart2, Eye, EyeOff, UserPlus, Loader2 } from 'lucide-react';

export default function Register() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const utils = trpc.useUtils();
  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success('注册成功！欢迎使用美股量化回测系统');
      setLocation('/');
    },
    onError: (err) => {
      toast.error(err.message || '注册失败，请重试');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    if (password !== confirmPwd) {
      toast.error('两次输入的密码不一致');
      return;
    }
    if (password.length < 6) {
      toast.error('密码长度至少6位');
      return;
    }
    registerMutation.mutate({
      username: username.trim(),
      password,
      name: displayName.trim() || undefined,
    });
  };

  const usernameError = username && !/^[a-zA-Z0-9_]+$/.test(username)
    ? '用户名只能包含字母、数字和下划线'
    : username && username.length < 3
    ? '用户名至少3个字符'
    : null;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 mb-4">
            <BarChart2 className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">美股量化回测</h1>
          <p className="text-muted-foreground text-sm mt-1">创建新账户</p>
        </div>

        {/* 注册表单 */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-sm font-medium">
                用户名 <span className="text-muted-foreground font-normal text-xs">（字母/数字/下划线，3-32位）</span>
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="请输入用户名"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                className={`bg-input border-border ${usernameError ? 'border-destructive' : ''}`}
                disabled={registerMutation.isPending}
              />
              {usernameError && (
                <p className="text-xs text-destructive">{usernameError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="displayName" className="text-sm font-medium">
                显示名称 <span className="text-muted-foreground font-normal text-xs">（可选）</span>
              </Label>
              <Input
                id="displayName"
                type="text"
                placeholder="您的昵称"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="bg-input border-border"
                disabled={registerMutation.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">
                密码 <span className="text-muted-foreground font-normal text-xs">（至少6位）</span>
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="请设置密码"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="bg-input border-border pr-10"
                  disabled={registerMutation.isPending}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPwd" className="text-sm font-medium">确认密码</Label>
              <Input
                id="confirmPwd"
                type={showPwd ? 'text' : 'password'}
                placeholder="再次输入密码"
                value={confirmPwd}
                onChange={e => setConfirmPwd(e.target.value)}
                autoComplete="new-password"
                className={`bg-input border-border ${confirmPwd && confirmPwd !== password ? 'border-destructive' : ''}`}
                disabled={registerMutation.isPending}
              />
              {confirmPwd && confirmPwd !== password && (
                <p className="text-xs text-destructive">两次密码不一致</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full gap-2 mt-2"
              disabled={
                registerMutation.isPending ||
                !username.trim() ||
                !password ||
                password !== confirmPwd ||
                !!usernameError
              }
            >
              {registerMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              {registerMutation.isPending ? '注册中...' : '注册'}
            </Button>
          </form>

          <div className="mt-4 pt-4 border-t border-border text-center">
            <p className="text-sm text-muted-foreground">
              已有账户？{' '}
              <Link href="/login" className="text-primary hover:underline font-medium">
                立即登录
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
