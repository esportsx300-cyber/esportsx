import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SignupForm } from '@/components/auth/AuthForms';
import { Skeleton } from '@/components/ui/Skeleton';
import { isGoogleAuthEnabled, isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create your E-SPORT X player account to compete in tournaments.',
};

export default function SignupPage() {
  const configured = isSupabaseConfigured();
  const googleEnabled = isGoogleAuthEnabled();

  return (
    <Suspense fallback={<Skeleton className="h-[540px] w-full rounded-2xl" />}>
      <SignupForm configured={configured} googleAuthEnabled={googleEnabled} />
    </Suspense>
  );
}
