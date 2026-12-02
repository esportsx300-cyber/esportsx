import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = {
  title: 'Official Rules',
  description:
    'Platform-wide competitive integrity, eligibility, roster lock, and fair-play standards for E-SPORT X tournaments.',
};

export default function RulesPage() {
  return (
    <div className="esx-container py-12 md:py-16 max-w-4xl space-y-8">
      <header className="space-y-3">
        <p className="label-tracked text-[#C4B5FD]">Competitive Governance</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Platform Competitive Rules
        </h1>
        <p className="text-base text-[#A1A1AA]">
          Standard regulations governing all sanctioned E-SPORT X competitions. Individual
          tournaments may specify additional title-specific rules on their event page.
        </p>
      </header>

      <div className="space-y-6">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            1. Account & Game ID Verification
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Every competitor must maintain an active, non-suspended account with accurate
            in-game identifiers matching their registered title. Multi-accounting or
            impersonation results in immediate disqualification and account suspension.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            2. Registration Locks & Roster Integrity
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Team entries capture a locked roster snapshot at the moment of registration. Squads
            must meet the exact minimum roster size prior to submitting. Cancellations are
            only permitted before the published registration deadline.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            3. Fair Play & Anti-Cheat Enforcement
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Use of unauthorized third-party software, exploits, stream sniping, match fixing, or
            win trading is strictly prohibited. Confirmed violations trigger permanent bans and
            forfeiture of tournament standings and points.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            4. Official Match Results & Appeals
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Match scores become official once verified and published by authorized moderators or
            admins. Every score edit or override is recorded in the platform audit log. Appeals
            may be filed via the Contact & Help Desk within 24 hours of match completion.
          </p>
        </Card>
      </div>
    </div>
  );
}
