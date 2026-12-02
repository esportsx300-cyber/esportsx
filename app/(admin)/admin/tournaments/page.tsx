import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/guards';
import { getAdminGames, getAdminTournaments } from '@/lib/data/admin';
import { TournamentsManagerClient } from '@/components/admin/TournamentsManagerClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Tournaments',
};

async function AdminTournamentsContent() {
  const ctx = await requireStaff(['admin', 'organizer']);
  const [tournaments, games] = await Promise.all([
    getAdminTournaments(),
    getAdminGames(),
  ]);
  return (
    <TournamentsManagerClient
      tournaments={tournaments}
      games={games}
      canDelete={ctx.profile.role === 'admin'}
    />
  );
}

export default function AdminTournamentsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={6} />}>
      <AdminTournamentsContent />
    </Suspense>
  );
}
