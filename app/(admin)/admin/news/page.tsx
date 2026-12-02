import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminNews } from '@/lib/data/admin';
import { NewsManagerClient } from '@/components/admin/NewsManagerClient';
import { TableSkeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — News CMS',
};

async function AdminNewsContent() {
  await requireAdmin();
  const posts = await getAdminNews();
  return <NewsManagerClient posts={posts} />;
}

export default function AdminNewsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
      <AdminNewsContent />
    </Suspense>
  );
}
