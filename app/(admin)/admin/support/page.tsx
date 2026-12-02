import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminSupportTickets } from '@/lib/data/admin';
import { SupportTicketsClient } from '@/components/admin/SupportTicketsClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Support',
};

async function AdminSupportContent() {
  await requireAdmin();
  const tickets = await getAdminSupportTickets();
  return <SupportTicketsClient tickets={tickets} />;
}

export default function AdminSupportPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={4} />}>
      <AdminSupportContent />
    </Suspense>
  );
}
