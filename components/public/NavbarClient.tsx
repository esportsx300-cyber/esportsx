'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, LayoutDashboard, ShieldCheck, LogIn, UserPlus } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ButtonLink } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import type { SessionSummary } from '@/lib/data/public';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/tournaments', label: 'Tournaments' },
  { href: '/games', label: 'Games' },
  { href: '/matches', label: 'Matches' },
  { href: '/leaderboards', label: 'Leaderboards' },
  { href: '/news', label: 'News' },
];

export function NavbarClient({ session }: { session: SessionSummary | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const isPrivileged =
    session && ['admin', 'organizer', 'moderator'].includes(session.role);

  return (
    <header className="sticky top-0 z-40 h-[72px] w-full border-b border-white/[0.08] bg-[#09090D]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-[#F8FAFC]"
      >
        Skip to main content
      </a>

      <div className="esx-container flex h-full items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            aria-label="E-SPORT X Home"
            className="inline-flex min-h-[44px] items-center rounded-lg pr-2"
          >
            <BrandLogo />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium transition-colors rounded-lg',
                    active
                      ? 'text-[#F8FAFC] bg-white/[0.06]'
                      : 'text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                  )}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#7C3AED]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {session ? (
            <>
              <NotificationBell initialUnread={session.unreadNotifications} />
              <div className="hidden sm:flex items-center gap-2">
                {isPrivileged && (
                  <ButtonLink href="/admin" variant="outline" size="sm">
                    <ShieldCheck className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                    Admin
                  </ButtonLink>
                )}
                <ButtonLink href="/dashboard" variant="primary" size="sm">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Dashboard
                </ButtonLink>
              </div>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5">
              <ButtonLink href="/auth/login" variant="ghost" size="sm">
                Sign In
              </ButtonLink>
              <ButtonLink href="/auth/signup" variant="primary" size="sm">
                Join Arena
              </ButtonLink>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-[#F8FAFC] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="Navigation"
      >
        <nav aria-label="Mobile" className="flex flex-col gap-1.5">
          <Link
            href="/"
            aria-current={pathname === '/' ? 'page' : undefined}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex min-h-[44px] items-center rounded-lg px-4 text-base font-medium transition-colors',
              pathname === '/'
                ? 'bg-[#7C3AED]/15 text-[#F8FAFC] border border-[#7C3AED]/40'
                : 'text-[#A1A1AA] hover:bg-white/5 hover:text-[#F8FAFC]'
            )}
          >
            Home
          </Link>
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex min-h-[44px] items-center rounded-lg px-4 text-base font-medium transition-colors',
                  active
                    ? 'bg-[#7C3AED]/15 text-[#F8FAFC] border border-[#7C3AED]/40'
                    : 'text-[#A1A1AA] hover:bg-white/5 hover:text-[#F8FAFC]'
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-white/[0.08] pt-6 flex flex-col gap-3">
          {session ? (
            <>
              <div className="rounded-xl border border-white/[0.08] bg-[#1B1B24] p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[#A1A1AA]">
                  Signed in as
                </p>
                <p className="mt-1 font-display text-base font-semibold text-[#F8FAFC]">
                  {session.gamerTag || session.username}
                </p>
              </div>
              <ButtonLink
                href="/dashboard"
                variant="primary"
                onClick={() => setMobileOpen(false)}
                className="w-full"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Player Dashboard
              </ButtonLink>
              {isPrivileged && (
                <ButtonLink
                  href="/admin"
                  variant="outline"
                  onClick={() => setMobileOpen(false)}
                  className="w-full"
                >
                  <ShieldCheck className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
                  Admin Console
                </ButtonLink>
              )}
            </>
          ) : (
            <>
              <ButtonLink
                href="/auth/signup"
                variant="primary"
                onClick={() => setMobileOpen(false)}
                className="w-full"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Join E-SPORT X
              </ButtonLink>
              <ButtonLink
                href="/auth/login"
                variant="secondary"
                onClick={() => setMobileOpen(false)}
                className="w-full"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign In
              </ButtonLink>
            </>
          )}
        </div>
      </Drawer>
    </header>
  );
}
