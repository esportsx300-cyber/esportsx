import { Suspense, type ReactNode } from 'react';
import { requireStaff } from '@/lib/auth/guards';
import { AdminShellClient } from '@/components/admin/AdminSidebar';
import { Skeleton } from '@/components/ui/Skeleton';

function AdminShellFallback() {
  return (
    <div className="min-h-dvh bg-[#09090D] flex">
      <div className="hidden lg:block w-64 border-r border-white/[0.08] bg-[#14141B] p-6 space-y-4">
        <Skeleton className="h-8 w-36" />
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
      <div className="flex-1 p-8 space-y-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    </div>
  );
}

async function AuthenticatedAdminShell({ children }: { children: ReactNode }) {
  const ctx = await requireStaff(['admin', 'organizer', 'moderator']);
  return <AdminShellClient profile={ctx.profile}>{children}</AdminShellClient>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AuthenticatedAdminShell>{children}</AuthenticatedAdminShell>
    </Suspense>
  );
}
