import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, KeyRound, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function ChangePassword() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, loading } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [done, setDone] = useState(false);

  const changePwdMutation = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setDone(true);
      toast.success('密码修改成功！');
    },
    onError: (err) => {
      toast.error(err.message || '密码修改失败');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) return;
    if (newPassword !== confirmPwd) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('新密码长度至少6位');
      return;
    }
    changePwdMutation.mutate({ oldPassword, newPassword });
  };

  if (loading) {
    return (
      <Layout>
        <div className="container py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <p className="text-muted-foreground mb-4">请先登录</p>
          <Link href="/login">
            <Button>去登录</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8">
        <div className="max-w-sm mx-auto">
          {/* 返回 */}
          <button
            onClick={() => setLocation('/')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </button>

          {/* 标题 */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 mb-3">
              <KeyRound className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground">修改密码</h1>
            <p className="text-muted-foreground text-sm mt-1">
              当前账户：<span className="text-foreground font-medium">{user?.username}</span>
            </p>
          </div>

          {/* 成功状态 */}
          {done ? (
            <div className="bg-card border border-emerald-500/30 rounded-xl p-6 text-center">
              <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-foreground mb-2">密码修改成功</h2>
              <p className="text-muted-foreground text-sm mb-4">您的密码已更新，下次登录请使用新密码。</p>
              <Link href="/">
                <Button className="w-full">返回首页</Button>
              </Link>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="oldPassword" className="text-sm font-medium">当前密码</Label>
                  <div className="relative">
                    <Input
                      id="oldPassword"
                      type={showOld ? 'text' : 'password'}
                      placeholder="请输入当前密码"
                      value={oldPassword}
                      onChange={e => setOldPassword(e.target.value)}
                      autoComplete="current-password"
                      className="bg-input border-border pr-10"
                      disabled={changePwdMutation.isPending}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOld(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="newPassword" className="text-sm font-medium">
                    新密码 <span className="text-muted-foreground font-normal text-xs">（至少6位）</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showNew ? 'text' : 'password'}
                      placeholder="请输入新密码"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      className="bg-input border-border pr-10"
                      disabled={changePwdMutation.isPending}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPwd" className="text-sm font-medium">确认新密码</Label>
                  <Input
                    id="confirmPwd"
                    type={showNew ? 'text' : 'password'}
                    placeholder="再次输入新密码"
                    value={confirmPwd}
                    onChange={e => setConfirmPwd(e.target.value)}
                    autoComplete="new-password"
                    className={`bg-input border-border ${confirmPwd && confirmPwd !== newPassword ? 'border-destructive' : ''}`}
                    disabled={changePwdMutation.isPending}
                  />
                  {confirmPwd && confirmPwd !== newPassword && (
                    <p className="text-xs text-destructive">两次密码不一致</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full gap-2 mt-2"
                  disabled={
                    changePwdMutation.isPending ||
                    !oldPassword ||
                    !newPassword ||
                    newPassword !== confirmPwd ||
                    newPassword.length < 6
                  }
                >
                  {changePwdMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  {changePwdMutation.isPending ? '修改中...' : '确认修改'}
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
