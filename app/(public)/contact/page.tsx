import { Suspense } from 'react';
import type { Metadata } from 'next';
import { HelpCircle, ShieldCheck } from 'lucide-react';
import { ContactFormClient } from '@/components/public/ContactFormClient';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Contact & Help',
  description:
    'Contact E-SPORT X operations for tournament support, match result inquiries, or account assistance.',
};

async function ContactFormWrapper() {
  let defaultName = '';
  let defaultEmail = '';

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      defaultEmail = user.email ?? '';
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, gamer_tag, username')
        .eq('id', user.id)
        .maybeSingle();
      if (profile) {
        defaultName = profile.full_name || profile.gamer_tag || profile.username || '';
      }
    }
  }

  return <ContactFormClient defaultName={defaultName} defaultEmail={defaultEmail} />;
}

export default function ContactPage() {
  return (
    <div className="esx-container py-12 md:py-16 max-w-5xl">
      <div className="mb-10 max-w-2xl">
        <p className="label-tracked text-[#C4B5FD]">Player Support</p>
        <h1 className="mt-2 font-display text-3xl md:text-4xl font-bold text-[#F8FAFC]">
          Contact & Help Desk
        </h1>
        <p className="mt-3 text-base text-[#A1A1AA]">
          Need assistance with tournament registration, roster eligibility, or match disputes?
          Submit a ticket directly to the E-SPORT X operations team.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <Suspense fallback={<Skeleton className="h-[440px] w-full rounded-xl" />}>
          <ContactFormWrapper />
        </Suspense>

        <div className="space-y-4">
          <Card className="space-y-3">
            <HelpCircle className="h-5 w-5 text-[#7C3AED]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Before Submitting a Dispute
            </h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Include your tournament URL slug, match ID from Match Center, and your team tag so
              moderators can audit logs promptly.
            </p>
          </Card>
          <Card className="space-y-3">
            <ShieldCheck className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Account & Privacy Requests
            </h2>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              You can manage public stats visibility and team invite permissions anytime from your
              Player Dashboard Settings.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
