import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminUsers } from '@/lib/data/admin';
import { UsersManagerClient } from '@/components/admin/UsersManagerClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Users',
};

async function AdminUsersContent() {
  const ctx = await requireAdmin();
  const users = await getAdminUsers();
  return <UsersManagerClient users={users} currentAdminId={ctx.userId} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={8} cols={6} />}>
      <AdminUsersContent />
    </Suspense>
  );
}
