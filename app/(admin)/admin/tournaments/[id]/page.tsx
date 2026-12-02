import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth/guards';
import { getAdminTournamentDetail } from '@/lib/data/admin';
import { TournamentAdminDetailClient } from '@/components/admin/TournamentAdminDetailClient';
import { DetailSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Tournament Detail',
};

async function AdminTournamentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff(['admin', 'organizer', 'moderator']);
  const { id } = await params;
  const detail = await getAdminTournamentDetail(id);
  if (!detail) notFound();

  return (
    <TournamentAdminDetailClient
      tournament={detail.tournament}
      registrations={detail.registrations}
      matches={detail.matches}
      standings={detail.standings}
    />
  );
}

export default function AdminTournamentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <AdminTournamentDetailContent params={params} />
    </Suspense>
  );
}
