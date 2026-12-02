import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing participation, accounts, teams, and moderation on E-SPORT X.',
};

export default function TermsPage() {
  return (
    <div className="esx-container py-12 md:py-16 max-w-4xl space-y-8">
      <header className="space-y-3">
        <p className="label-tracked text-[#93C5FD]">Platform Agreement</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Terms of Service
        </h1>
        <p className="text-sm text-[#A1A1AA]">Last updated: November 2026</p>
      </header>

      <div className="space-y-6">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            1. Account Eligibility & Conduct
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            By registering an E-SPORT X account, you agree to provide accurate identity
            information, refrain from abusive conduct or unauthorized automation, and abide by
            official competition rulings.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            2. Tournaments & Moderation Decisions
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Tournament schedules, capacity limits, and prize allocations are enforced as
            published on each event page. E-SPORT X moderators and administrators reserve the
            right to suspend or ban accounts that violate competitive integrity or platform rules.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            3. User-Submitted Content
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Team names, tags, logos, and profile bios must not infringe intellectual property or
            contain offensive material. Administrators may remove non-compliant assets without
            prior notice.
          </p>
        </Card>
      </div>
    </div>
  );
}
