import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminGames } from '@/lib/data/admin';
import { GamesManagerClient } from '@/components/admin/GamesManagerClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Games',
};

async function AdminGamesContent() {
  await requireAdmin();
  const games = await getAdminGames();
  return <GamesManagerClient games={games} />;
}

export default function AdminGamesPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
      <AdminGamesContent />
    </Suspense>
  );
}
