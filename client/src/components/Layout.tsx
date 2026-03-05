import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  BarChart2, History, Database, PlusCircle, TrendingUp,
  LogIn, LogOut, User, KeyRound, ChevronDown, Menu, X, Scan, GitCompare, FlaskConical
} from 'lucide-react';
import { useAuth } from '@/_core/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/', label: '首页', icon: TrendingUp },
  { href: '/backtest/new', label: '新建回测', icon: PlusCircle },
  { href: '/history', label: '回测历史', icon: History },
  { href: '/signals', label: '今日信号', icon: Scan },
  { href: '/compare', label: '回测对比', icon: GitCompare },
  { href: '/stocks', label: '股票池', icon: Database },
  { href: '/test', label: '测试页', icon: FlaskConical },
];

export default function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success('已退出登录');
      setLocation('/login');
      setMobileOpen(false);
    },
  });

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container flex items-center h-14 gap-3">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0" onClick={closeMobile}>
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center">
              <BarChart2 className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm tracking-tight text-foreground whitespace-nowrap">
              美股量化回测
            </span>
          </Link>

          {/* 桌面端导航链接 */}
          <nav className="hidden md:flex items-center gap-1 flex-1">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-accent text-accent-foreground font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* 桌面端用户区域 */}
          <div className="hidden md:flex items-center gap-2 shrink-0 ml-auto">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-accent/50">
                    <User className="w-3.5 h-3.5" />
                    <span className="max-w-24 truncate">{user?.name ?? (user as any)?.username ?? '用户'}</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground border-b border-border mb-1">
                    @{(user as any)?.username ?? user?.name}
                  </div>
                  <DropdownMenuItem onClick={() => setLocation('/change-password')} className="cursor-pointer gap-2">
                    <KeyRound className="w-3.5 h-3.5" />
                    修改密码
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => logout.mutate()}
                    className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    退出登录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link href="/register">
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground">注册</Button>
                </Link>
                <Link href="/login">
                  <Button size="sm" className="h-7 text-xs">
                    <LogIn className="w-3.5 h-3.5 mr-1" />
                    登录
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* 手机端右侧：用户名 + 汉堡菜单 */}
          <div className="flex md:hidden items-center gap-2 ml-auto shrink-0">
            {isAuthenticated && (
              <span className="text-xs text-muted-foreground max-w-20 truncate">
                {(user as any)?.username ?? user?.name}
              </span>
            )}
            <button
              onClick={() => setMobileOpen(v => !v)}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
              aria-label="菜单"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* 手机端展开菜单 */}
        {mobileOpen && (
          <div className="md:hidden border-t border-border bg-background/98 pb-3">
            <nav className="container pt-2 space-y-0.5">
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href} onClick={closeMobile}>
                    <button
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors text-left ${
                        isActive
                          ? 'bg-accent text-accent-foreground font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </button>
                  </Link>
                );
              })}

              {/* 手机端用户操作 */}
              <div className="pt-2 mt-2 border-t border-border space-y-0.5">
                {isAuthenticated ? (
                  <>
                    <Link href="/change-password" onClick={closeMobile}>
                      <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors">
                        <KeyRound className="w-4 h-4 shrink-0" />
                        修改密码
                      </button>
                    </Link>
                    <button
                      onClick={() => logout.mutate()}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      退出登录
                    </button>
                  </>
                ) : (
                  <div className="flex gap-2 px-3 pt-1">
                    <Link href="/register" onClick={closeMobile} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">注册</Button>
                    </Link>
                    <Link href="/login" onClick={closeMobile} className="flex-1">
                      <Button size="sm" className="w-full gap-1.5">
                        <LogIn className="w-3.5 h-3.5" />
                        登录
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* 主内容区 */}
      <main className="flex-1 min-w-0">
        {children}
      </main>

      {/* 底部 */}
      <footer className="border-t border-border py-3">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-muted-foreground">
          <span>美股量化回测系统 · 数据来源: Yahoo Finance</span>
          <span>仅供学习研究，不构成投资建议</span>
        </div>
      </footer>
    </div>
  );
}
