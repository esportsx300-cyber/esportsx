import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/AuthForms';
import { Skeleton } from '@/components/ui/Skeleton';
import { isGoogleAuthEnabled, isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your E-SPORT X player account.',
};

export default function LoginPage() {
  const configured = isSupabaseConfigured();
  const googleEnabled = isGoogleAuthEnabled();

  return (
    <Suspense fallback={<Skeleton className="h-[460px] w-full rounded-2xl" />}>
      <LoginForm configured={configured} googleAuthEnabled={googleEnabled} />
    </Suspense>
  );
}
