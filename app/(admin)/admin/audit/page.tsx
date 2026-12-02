import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminAuditLogs } from '@/lib/data/admin';
import { AuditLogClient } from '@/components/admin/AuditLogClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Audit Log',
};

async function AdminAuditContent() {
  await requireAdmin();
  const logs = await getAdminAuditLogs();
  return <AuditLogClient logs={logs} />;
}

export default function AdminAuditPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={10} cols={5} />}>
      <AdminAuditContent />
    </Suspense>
  );
}
