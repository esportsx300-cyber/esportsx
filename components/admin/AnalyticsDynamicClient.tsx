'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/Skeleton';
import type { AnalyticsPayload } from './AnalyticsCharts';

const DynamicAnalyticsCharts = dynamic(
  () => import('./AnalyticsCharts').then((mod) => mod.AnalyticsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-80 w-full rounded-xl" />
        ))}
      </div>
    ),
  }
);

export function AnalyticsDynamicClient({ data }: { data: AnalyticsPayload }) {
  return <DynamicAnalyticsCharts data={data} />;
}
