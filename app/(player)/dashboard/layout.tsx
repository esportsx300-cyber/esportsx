import { Suspense, type ReactNode } from 'react';
import { requireUser } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PlayerShellClient } from '@/components/dashboard/PlayerSidebar';
import { Skeleton } from '@/components/ui/Skeleton';

function DashboardShellFallback() {
  return (
    <div className="min-h-dvh bg-[#09090D] flex">
      <div className="hidden lg:block w-64 border-r border-white/[0.08] bg-[#14141B] p-6 space-y-4">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="flex-1 p-8 space-y-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

async function AuthenticatedPlayerShell({ children }: { children: ReactNode }) {
  const ctx = await requireUser();
  const supabase = await createServerSupabaseClient();
  let unreadCount = 0;

  if (supabase) {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', ctx.userId)
      .eq('is_read', false);
    unreadCount = count ?? 0;
  }

  return (
    <PlayerShellClient profile={ctx.profile} unreadCount={unreadCount}>
      {children}
    </PlayerShellClient>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardShellFallback />}>
      <AuthenticatedPlayerShell>{children}</AuthenticatedPlayerShell>
    </Suspense>
  );
}
