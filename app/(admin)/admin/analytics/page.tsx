import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/guards';
import { getAdminAnalyticsData } from '@/lib/data/admin';
import { AnalyticsDynamicClient } from '@/components/admin/AnalyticsDynamicClient';
import { Skeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Admin — Analytics',
};

async function AdminAnalyticsContent() {
  await requireAdmin();
  const data = await getAdminAnalyticsData();
  return <AnalyticsDynamicClient data={data} />;
}

export default function AdminAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="label-tracked text-[#3B82F6]">Database Aggregation Telemetry</p>
        <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F8FAFC]">
          Platform Analytics
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Live charts computed strictly from persistent Supabase registration, tournament, and game records.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-xl" />
            ))}
          </div>
        }
      >
        <AdminAnalyticsContent />
      </Suspense>
    </div>
  );
}
