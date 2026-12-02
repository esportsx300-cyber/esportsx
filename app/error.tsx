'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#09090D] px-6 py-16">
      <div className="max-w-md w-full rounded-2xl border border-[#EF4444]/30 bg-[#1B1B24] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/15 text-[#FCA5A5]">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="label-tracked text-[#FCA5A5]">System Interruption</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
          An unexpected error interrupted rendering this page. You can retry the request or return to the homepage.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={reset} variant="primary">
            Try Again
          </Button>
          <ButtonLink href="/" variant="secondary">
            Go Home
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
