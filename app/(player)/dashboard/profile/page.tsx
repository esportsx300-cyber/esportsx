import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/guards';
import {
  getAllActiveGamesForSelect,
  getPlayerDashboardData,
} from '@/lib/data/player';
import { ProfileEditorClient } from '@/components/dashboard/ProfileEditorClient';
import { Skeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Profile & Game IDs',
};

async function ProfileContent() {
  const ctx = await requireUser();
  const [games, dash] = await Promise.all([
    getAllActiveGamesForSelect(),
    getPlayerDashboardData(ctx.userId),
  ]);

  return (
    <ProfileEditorClient
      profile={ctx.profile}
      games={games}
      initialGameIds={dash.gameIds}
    />
  );
}

export default function DashboardProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Identity & Eligibility</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Profile & Game IDs
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Configure your public player identity, avatar, and verified in-game identifiers.
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-[520px] w-full rounded-xl" />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
