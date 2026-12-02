import { Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#09090D] px-6 py-16">
      <div className="max-w-md w-full rounded-2xl border border-white/[0.08] bg-[#1B1B24] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#7C3AED]/35 bg-[#7C3AED]/15 text-[#C4B5FD]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="label-tracked text-[#C4B5FD]">404 — Route Not Found</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Arena sector does not exist
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
          The tournament, profile, or page you requested could not be found or is no longer public.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" variant="primary">
            Return Home
          </ButtonLink>
          <ButtonLink href="/tournaments" variant="secondary">
            Browse Tournaments
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
