import type { Metadata } from 'next';
import { Award, Lock, ShieldCheck, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ButtonLink } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'About E-SPORT X',
  description:
    'Learn how E-SPORT X delivers structured competitive esports tournaments, verified rosters, and auditable standings.',
};

export default function AboutPage() {
  return (
    <div className="esx-container py-12 md:py-16 space-y-12 max-w-5xl">
      <header className="space-y-4">
        <p className="label-tracked text-[#C4B5FD]">Platform Architecture</p>
        <h1 className="font-display text-3xl md:text-5xl font-bold text-[#F8FAFC]">
          Built for verified competitive play.
        </h1>
        <p className="max-w-3xl text-base md:text-lg leading-relaxed text-[#A1A1AA]">
          E-SPORT X is a disciplined competitive gaming platform engineered around fairness,
          verifiable match outcomes, atomic tournament registration, and accountable moderation.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <ShieldCheck className="h-6 w-6 text-[#7C3AED]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Atomic Slot & Roster Integrity
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Tournament entries lock team rosters at submission time inside PostgreSQL transactions,
            preventing duplicate registrations, mid-bracket roster swaps, or oversubscribed brackets.
          </p>
        </Card>

        <Card className="space-y-3">
          <Users className="h-6 w-6 text-[#3B82F6]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Captain & Squad Governance
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Teams operate with clear captain, co-captain, member, and substitute permissions,
            requiring safe leadership transfer before a captain can depart.
          </p>
        </Card>

        <Card className="space-y-3">
          <Award className="h-6 w-6 text-[#10B981]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Audited Standings & Rankings
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Every official match update feeds directly into tournament standings, seasonal leaderboard
            points, and an immutable administrative audit trail.
          </p>
        </Card>

        <Card className="space-y-3">
          <Lock className="h-6 w-6 text-[#C4B5FD]" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Privacy & Role-Based Security
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Row-level security policies isolate private emails, drafts, and admin logs while letting
            players control public visibility of their competitive stats and history.
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <ButtonLink href="/tournaments" variant="primary" size="lg">
          Browse Tournaments
        </ButtonLink>
        <ButtonLink href="/contact" variant="secondary" size="lg">
          Contact Operations
        </ButtonLink>
      </div>
    </div>
  );
}
