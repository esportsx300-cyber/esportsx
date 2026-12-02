'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gamepad2,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Newspaper,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import type { Profile, UserRole } from '@/types/database';
import { cn } from '@/lib/utils';

interface AdminNavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  exact?: boolean;
}

const ADMIN_NAV: AdminNavItem[] = [
  {
    href: '/admin',
    label: 'Overview',
    icon: LayoutDashboard,
    roles: ['admin', 'organizer', 'moderator'],
    exact: true,
  },
  {
    href: '/admin/users',
    label: 'Users',
    icon: Users,
    roles: ['admin'],
  },
  {
    href: '/admin/games',
    label: 'Games',
    icon: Gamepad2,
    roles: ['admin'],
  },
  {
    href: '/admin/tournaments',
    label: 'Tournaments',
    icon: Trophy,
    roles: ['admin', 'organizer'],
  },
  {
    href: '/admin/matches',
    label: 'Matches',
    icon: Swords,
    roles: ['admin', 'organizer', 'moderator'],
  },
  {
    href: '/admin/news',
    label: 'News CMS',
    icon: Newspaper,
    roles: ['admin'],
  },
  {
    href: '/admin/analytics',
    label: 'Analytics',
    icon: BarChart3,
    roles: ['admin'],
  },
  {
    href: '/admin/audit',
    label: 'Audit Trail',
    icon: History,
    roles: ['admin'],
  },
  {
    href: '/admin/support',
    label: 'Support Tickets',
    icon: LifeBuoy,
    roles: ['admin'],
  },
];

export function AdminShellClient({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = ADMIN_NAV.filter((item) =>
    item.roles.includes(profile.role)
  );

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast({ variant: 'info', title: 'Signed out of Admin Console' });
    router.push('/');
    router.refresh();
  };

  const renderLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Admin Console" className="flex-1 space-y-1 p-3">
      {visibleItems.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              'flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              active
                ? 'bg-[#7C3AED] text-[#F8FAFC] shadow-[0_2px_12px_rgba(124,58,237,0.3)]'
                : 'text-[#A1A1AA] hover:bg-white/[0.05] hover:text-[#F8FAFC]',
              isCollapsed && 'justify-center px-2'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-[#09090D] text-[#F8FAFC] flex">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col shrink-0 border-r border-white/[0.08] bg-[#14141B] transition-[width] duration-200',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        )}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-white/[0.08] px-4">
          <Link href="/admin" aria-label="E-SPORT X Admin Console">
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-[#F8FAFC]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {renderLinks(collapsed)}

        <div className="border-t border-white/[0.08] p-3 space-y-2">
          <Link
            href="/"
            className={cn(
              'flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 text-xs font-medium text-[#A1A1AA] hover:bg-white/5 hover:text-[#F8FAFC]',
              collapsed && 'justify-center px-2'
            )}
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Public Arena</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              'flex w-full min-h-[40px] items-center gap-2.5 rounded-lg px-3 text-xs font-medium text-[#FCA5A5] hover:bg-[#EF4444]/10',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-white/[0.08] bg-[#09090D]/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-[#F8FAFC]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <p className="label-tracked text-[#3B82F6]">Operations Console</p>
              <p className="text-xs text-[#A1A1AA]">
                Isolated Admin Shell • RBAC Protected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="blue">{profile.role}</Badge>
            <span className="hidden sm:inline text-sm font-medium text-[#F8FAFC]">
              {profile.gamer_tag || profile.username}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Admin Console"
        side="left"
      >
        {renderLinks(false, () => setMobileOpen(false))}
        <div className="mt-6 border-t border-white/[0.08] pt-4 space-y-2">
          <Link
            href="/"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm text-[#A1A1AA] hover:bg-white/5 hover:text-[#F8FAFC]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View Public Arena
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm text-[#FCA5A5] hover:bg-[#EF4444]/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </Drawer>
    </div>
  );
}
