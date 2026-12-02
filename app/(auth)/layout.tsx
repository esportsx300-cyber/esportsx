import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#09090D] text-[#F8FAFC]">
      <header className="border-b border-white/[0.08] bg-[#09090D]/90">
        <div className="esx-container flex h-[72px] items-center justify-between">
          <Link href="/" aria-label="E-SPORT X Home">
            <BrandLogo />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Arena
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
