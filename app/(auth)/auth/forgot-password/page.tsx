import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/AuthForms';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Request a password reset link for your E-SPORT X account.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm configured={isSupabaseConfigured()} />;
}
