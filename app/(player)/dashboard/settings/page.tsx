import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/guards';
import { SettingsClient } from '@/components/dashboard/SettingsClient';
import { Skeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Account Settings',
};

async function SettingsContent() {
  const ctx = await requireUser();
  return (
    <SettingsClient
      initialPrivacy={ctx.profile.privacy_settings}
      email={ctx.email}
    />
  );
}

export default function DashboardSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Security & Privacy</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Manage public profile visibility, team invitation permissions, and credentials.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
