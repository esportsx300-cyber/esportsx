import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/AuthForms';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Update your E-SPORT X account password.',
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm configured={isSupabaseConfigured()} />;
}
