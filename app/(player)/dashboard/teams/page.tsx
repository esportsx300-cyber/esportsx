import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/guards';
import {
  getAllActiveGamesForSelect,
  getPlayerDashboardData,
} from '@/lib/data/player';
import { TeamManagerClient } from '@/components/dashboard/TeamManagerClient';
import { Skeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Teams & Rosters',
};

async function TeamsContent() {
  const ctx = await requireUser();
  const [dash, games] = await Promise.all([
    getPlayerDashboardData(ctx.userId),
    getAllActiveGamesForSelect(),
  ]);

  return (
    <TeamManagerClient
      currentUserId={ctx.userId}
      teams={dash.teams}
      incomingInvites={dash.incomingInvites}
      outgoingInvites={dash.outgoingInvites}
      games={games}
    />
  );
}

export default function DashboardTeamsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <TeamsContent />
    </Suspense>
  );
}
