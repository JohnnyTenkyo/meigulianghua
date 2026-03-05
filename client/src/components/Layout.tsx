import { Link, useLocation } from 'wouter';
import { BarChart2, History, Database, PlusCircle, TrendingUp, LogIn, LogOut, User, KeyRound, ChevronDown } from 'lucide-react';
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
  { href: '/stocks', label: '股票池', icon: Database },
];

export default function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success('已退出登录');
      setLocation('/login');
    },
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container flex items-center h-14 gap-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center">
              <BarChart2 className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm tracking-tight text-foreground">
              美股量化回测
            </span>
          </Link>

          {/* 导航链接 */}
          <nav className="flex items-center gap-1 flex-1">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                      isActive
                        ? 'bg-accent text-accent-foreground font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* 用户区域 */}
          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-md hover:bg-accent/50">
                    <User className="w-3.5 h-3.5" />
                    <span className="max-w-24 truncate">{user?.name ?? user?.username ?? '用户'}</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground border-b border-border mb-1">
                    @{(user as any)?.username ?? user?.name}
                  </div>
                  <DropdownMenuItem
                    onClick={() => setLocation('/change-password')}
                    className="cursor-pointer gap-2"
                  >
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
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground">
                    注册
                  </Button>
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
        </div>
      </header>

      {/* 主内容区 */}
      <main className="flex-1">
        {children}
      </main>

      {/* 底部 */}
      <footer className="border-t border-border py-3">
        <div className="container flex items-center justify-between text-xs text-muted-foreground">
          <span>美股量化回测系统 · 数据来源: Yahoo Finance</span>
          <span>仅供学习研究，不构成投资建议</span>
        </div>
      </footer>
    </div>
  );
}
