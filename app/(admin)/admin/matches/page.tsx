import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/guards';
import { getAdminMatches } from '@/lib/data/admin';
import { MatchesManagerClient } from '@/components/admin/MatchesManagerClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Matches',
};

async function AdminMatchesContent() {
  await requireStaff(['admin', 'organizer', 'moderator']);
  const data = await getAdminMatches();
  return (
    <MatchesManagerClient
      matches={data.matches}
      tournaments={data.tournaments}
      registrationsByTournament={data.registrationsByTournament}
    />
  );
}

export default function AdminMatchesPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
      <AdminMatchesContent />
    </Suspense>
  );
}
