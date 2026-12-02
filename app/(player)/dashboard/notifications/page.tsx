import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/guards';
import { getPlayerDashboardData } from '@/lib/data/player';
import { NotificationsCenterClient } from '@/components/dashboard/NotificationsCenterClient';
import { Skeleton } from '@/components/ui/Skeleton';

export const metadata: Metadata = {
  title: 'Notifications',
};

async function NotificationsContent() {
  const ctx = await requireUser();
  const dash = await getPlayerDashboardData(ctx.userId);
  return <NotificationsCenterClient initialNotifications={dash.notifications} />;
}

export default function DashboardNotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-14 w-64" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      }
    >
      <NotificationsContent />
    </Suspense>
  );
}
