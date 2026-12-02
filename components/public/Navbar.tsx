import { Suspense } from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { Skeleton } from '@/components/ui/Skeleton';
import { getSessionSummary } from '@/lib/data/public';
import { NavbarClient } from './NavbarClient';

function NavbarStaticFallback() {
  return (
    <header className="sticky top-0 z-40 h-[72px] w-full border-b border-white/[0.08] bg-[#09090D]/90 backdrop-blur-md">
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
            {['Tournaments', 'Games', 'Matches', 'Leaderboards', 'News'].map((label) => (
              <span
                key={label}
                className="inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium text-[#A1A1AA]"
              >
                {label}
              </span>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
    </header>
  );
}

async function DynamicNavbar() {
  const session = await getSessionSummary();
  return <NavbarClient session={session} />;
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarStaticFallback />}>
      <DynamicNavbar />
    </Suspense>
  );
}
