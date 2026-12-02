import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How E-SPORT X collects, protects, and scopes player account and competitive data.',
};

export default function PrivacyPage() {
  return (
    <div className="esx-container py-12 md:py-16 max-w-4xl space-y-8">
      <header className="space-y-3">
        <p className="label-tracked text-[#93C5FD]">Data Protection</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#A1A1AA]">Last updated: November 2026</p>
      </header>

      <div className="space-y-6">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Information We Collect
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            E-SPORT X collects account registration details (email address, username, gamer tag),
            optional public bio and avatar uploads, linked per-game IDs, team memberships, and
            tournament match records necessary to operate competitive events.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Email Privacy & Public Profile Controls
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            Private email addresses are never exposed on public endpoints or player profiles.
            Players control public visibility of their competitive stats, tournament history, and
            team invitation eligibility directly in Account Settings.
          </p>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Security & Retention
          </h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            All data access is governed by Supabase Row Level Security (RLS) policies and
            server-side authorization guards. Administrative moderation and score overrides are
            logged in immutable audit trails for competitive integrity.
          </p>
        </Card>
      </div>
    </div>
  );
}
