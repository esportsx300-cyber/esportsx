'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { useToast } from '@/components/ui/Toast';
import type { Profile } from '@/types/database';
import { cn } from '@/lib/utils';

const PLAYER_NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/profile', label: 'Profile & IDs', icon: User },
  { href: '/dashboard/teams', label: 'Teams', icon: Users },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function PlayerShellClient({
  profile,
  unreadCount,
  children,
}: {
  profile: Profile;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const isStaff = ['admin', 'organizer', 'moderator'].includes(profile.role);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      toast({
        variant: 'info',
        title: 'Signed out',
        description: 'Your session has ended securely.',
      });
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#09090D] text-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Player dashboard navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-white/[0.08] bg-[#14141B]"
      >
        <div className="flex h-[72px] items-center border-b border-white/[0.08] px-6">
          <Link href="/" aria-label="E-SPORT X Home">
            <BrandLogo />
          </Link>
        </div>

        <nav className="flex-1 space-y-1.5 p-4">
          {PLAYER_NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-[#7C3AED]/15 text-[#F8FAFC] border border-[#7C3AED]/40'
                    : 'text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#F8FAFC]'
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.href === '/dashboard/notifications' && unreadCount > 0 && (
                  <span className="rounded-full bg-[#7C3AED] px-2 py-0.5 text-[11px] font-bold text-[#F8FAFC] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          {isStaff && (
            <Link
              href="/admin"
              className="mt-4 flex min-h-[44px] items-center gap-3 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-3.5 py-2.5 text-sm font-medium text-[#93C5FD] hover:bg-[#3B82F6]/20"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="border-t border-white/[0.08] p-4 space-y-2">
          <Link
            href={`/players/${profile.username}`}
            className="flex min-h-[40px] items-center justify-between rounded-lg px-3 text-xs font-medium text-[#A1A1AA] hover:bg-white/5 hover:text-[#F8FAFC]"
          >
            <span>Public Profile</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full min-h-[40px] items-center gap-2 rounded-lg px-3 text-xs font-medium text-[#FCA5A5] hover:bg-[#EF4444]/10"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090D]/90 backdrop-blur-md">
          <div className="flex h-[72px] items-center justify-between px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-3 lg:hidden">
              <Link href="/" aria-label="E-SPORT X Home">
                <BrandLogo compact />
              </Link>
              <span className="font-display text-sm font-semibold text-[#F8FAFC]">
                Dashboard
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-4 text-sm">
              <Link
                href="/tournaments"
                className="text-[#A1A1AA] hover:text-[#F8FAFC]"
              >
                Browse Tournaments
              </Link>
              <span className="text-white/15">•</span>
              <Link
                href="/matches"
                className="text-[#A1A1AA] hover:text-[#F8FAFC]"
              >
                Match Center
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell initialUnread={unreadCount} />
              <Link
                href={`/players/${profile.username}`}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 bg-[#14141B] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#7C3AED]/50"
              >
                <span>{profile.gamer_tag || profile.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
                className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-[#FCA5A5]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <nav
            aria-label="Dashboard sections"
            className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] px-4 py-2"
          >
            {PLAYER_NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap',
                    active
                      ? 'bg-[#7C3AED] text-[#F8FAFC]'
                      : 'bg-[#14141B] text-[#A1A1AA]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
