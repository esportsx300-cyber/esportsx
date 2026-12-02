'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, MailCheck, AlertCircle, LogIn, UserPlus, KeyRound } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '@/lib/validators/auth';

function ConfigNotice({ configured }: { configured: boolean }) {
  if (configured) return null;
  return (
    <div
      role="status"
      className="mb-5 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FCD34D] flex items-start gap-2.5"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>
        Supabase environment variables are not configured yet. Add{' '}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
        <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
        <code className="font-mono">.env.local</code> to enable authentication.
      </span>
    </div>
  );
}

function GoogleAuthButton({
  enabled,
  nextPath,
}: {
  enabled: boolean;
  nextPath: string;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  if (!enabled) return null;

  const handleGoogleSignIn = async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      toast({
        variant: 'error',
        title: 'Supabase unconfigured',
        description: 'Configure Supabase environment variables first.',
      });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      toast({
        variant: 'error',
        title: 'Google sign-in failed',
        description: error.message,
      });
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-center text-xs uppercase tracking-[0.08em] text-[#71717A]">
        <span className="h-px flex-1 bg-white/10" />
        <span className="px-3">Or continue with</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <Button
        type="button"
        variant="secondary"
        onClick={handleGoogleSignIn}
        loading={loading}
        className="w-full"
      >
        Continue with Google
      </Button>
    </div>
  );
}

export function LoginForm({
  configured,
  googleAuthEnabled,
}: {
  configured: boolean;
  googleAuthEnabled: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const nextParam = searchParams.get('next');
  const nextPath =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : '/dashboard';
  const urlError = searchParams.get('error_code') || searchParams.get('error');

  const getInitialAuthError = (errCode: string | null): string | null => {
    if (errCode === 'account_restricted') {
      return 'This account is suspended or banned. Contact support for assistance.';
    }
    if (errCode === 'otp_expired' || errCode === 'access_denied') {
      return 'That verification link has already been used or expired. If you already clicked it once, your account is likely confirmed — try signing in below, or resend a fresh confirmation email.';
    }
    if (errCode === 'auth_callback_failed') {
      return 'Email verification or sign-in link expired or was already opened. Try signing in below or resend a new link.';
    }
    return null;
  };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(() =>
    getInitialAuthError(urlError)
  );
  const [showResend, setShowResend] = useState<boolean>(
    urlError === 'otp_expired' ||
      urlError === 'access_denied' ||
      urlError === 'auth_callback_failed'
  );
  const [resending, setResending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const hashCode = hashParams.get('error_code') || hashParams.get('error');
    const msg = getInitialAuthError(hashCode);
    if (msg) {
      void Promise.resolve().then(() => {
        setFormError(msg);
        if (
          hashCode === 'otp_expired' ||
          hashCode === 'access_denied' ||
          hashCode === 'auth_callback_failed'
        ) {
          setShowResend(true);
        }
      });
    }
  }, []);

  const handleResendConfirmation = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Enter your registered email address above to resend confirmation.',
      }));
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) {
        toast({
          variant: 'error',
          title: 'Could not resend email',
          description: error.message,
        });
        return;
      }
      toast({
        variant: 'success',
        title: 'Confirmation Email Sent',
        description: `Sent a fresh verification link to ${cleanEmail}.`,
      });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFormError('Supabase client is not configured.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setFormError(error.message);
        if (error.message.toLowerCase().includes('confirm')) {
          setShowResend(true);
        }
        return;
      }

      toast({
        variant: 'success',
        title: 'Welcome back',
        description: 'Signed in to E-SPORT X.',
      });
      router.push(nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Competitor Access</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Sign in to E-SPORT X
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Manage your teams, game IDs, and tournament registrations.
        </p>
      </div>

      <ConfigNotice configured={configured} />

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#FCA5A5] space-y-2.5"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
          {showResend && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={resending}
              onClick={handleResendConfirmation}
            >
              Resend Confirmation Email
            </Button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
        />

        <div className="space-y-1.5">
          <div className="relative">
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              className="pr-12"
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-[34px] inline-flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] hover:text-[#F8FAFC]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="flex justify-end">
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          className="w-full"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Sign In
        </Button>
      </form>

      <GoogleAuthButton enabled={googleAuthEnabled} nextPath={nextPath} />

      <p className="text-center text-sm text-[#A1A1AA]">
        New to E-SPORT X?{' '}
        <Link href="/auth/signup" className="font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]">
          Create Player Account
        </Link>
      </p>
    </Card>
  );
}

export function SignupForm({
  configured,
  googleAuthEnabled,
}: {
  configured: boolean;
  googleAuthEnabled: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [gamerTag, setGamerTag] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resendingSignup, setResendingSignup] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const parsed = signupSchema.safeParse({
      fullName,
      username,
      gamerTag,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFormError('Supabase client is not configured.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          data: {
            full_name: parsed.data.fullName,
            username: parsed.data.username.toLowerCase(),
            gamer_tag: parsed.data.gamerTag,
          },
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      if (data.session) {
        toast({
          variant: 'success',
          title: 'Account Created',
          description: 'Welcome to E-SPORT X.',
        });
        router.push('/dashboard');
        router.refresh();
        return;
      }

      setVerificationSent(true);
      toast({
        variant: 'info',
        title: 'Verify Your Email',
        description: 'Check your inbox to confirm your E-SPORT X account.',
      });
    } finally {
      setLoading(false);
    }
  };

  if (verificationSent) {
    const handleResendSignup = async () => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) return;
      setResendingSignup(true);
      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) {
          toast({ variant: 'error', title: 'Resend failed', description: error.message });
          return;
        }
        toast({
          variant: 'success',
          title: 'Email Resent',
          description: 'A fresh confirmation link has been sent.',
        });
      } finally {
        setResendingSignup(false);
      }
    };

    return (
      <Card padding="lg" className="text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
          Check your email
        </h1>
        <p className="text-sm leading-relaxed text-[#A1A1AA]">
          We sent a verification link to <strong className="text-[#F8FAFC]">{email}</strong>.
          Confirm your address to activate your player profile and enter tournaments.
        </p>
        <div className="pt-2 flex flex-col items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={resendingSignup}
            onClick={handleResendSignup}
          >
            Resend Confirmation Email
          </Button>
          <Link
            href="/auth/login"
            className="inline-flex text-sm font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]"
          >
            Return to Sign In
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Join the Arena</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Create Player Account
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          All new accounts start with standard player access and verified tournament eligibility.
        </p>
      </div>

      <ConfigNotice configured={configured} />

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#FCA5A5]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Full Name"
          name="fullName"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
          placeholder="Jordan Mercer"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Username"
            name="username"
            autoComplete="username"
            hint="3–24 chars (letters, digits, _)"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            placeholder="jmercer_x"
          />
          <Input
            label="Gamer Tag"
            name="gamerTag"
            required
            value={gamerTag}
            onChange={(e) => setGamerTag(e.target.value)}
            error={errors.gamerTag}
            placeholder="VortexX"
          />
        </div>

        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
        />

        <div className="relative">
          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            hint="Minimum 8 characters"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            className="pr-12"
          />
          <button
            type="button"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 top-[52px] inline-flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] hover:text-[#F8FAFC]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <Input
          label="Confirm Password"
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          className="w-full"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Create Account
        </Button>
      </form>

      <GoogleAuthButton enabled={googleAuthEnabled} nextPath="/dashboard" />

      <p className="text-center text-sm text-[#A1A1AA]">
        Already registered?{' '}
        <Link href="/auth/login" className="font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]">
          Sign In
        </Link>
      </p>
    </Card>
  );
}

export function ForgotPasswordForm({ configured }: { configured: boolean }) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError('Supabase client is not configured.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        parsed.data.email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        }
      );

      if (resetErr) {
        setError(resetErr.message);
        return;
      }

      setSent(true);
      toast({
        variant: 'success',
        title: 'Reset Link Sent',
        description: 'Check your email inbox for password recovery instructions.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Account Recovery</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Enter your account email and we will send a secure password recovery link.
        </p>
      </div>

      <ConfigNotice configured={configured} />

      {sent ? (
        <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-4 text-sm text-[#6EE7B7]">
          Recovery instructions have been sent to <strong>{email}</strong> if an account exists.
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            placeholder="you@example.com"
          />
          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Send Recovery Link
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-[#A1A1AA]">
        Remembered your password?{' '}
        <Link href="/auth/login" className="font-semibold text-[#C4B5FD] hover:text-[#F8FAFC]">
          Back to Sign In
        </Link>
      </p>
    </Card>
  );
}

export function ResetPasswordForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFormError('Supabase client is not configured.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      toast({
        variant: 'success',
        title: 'Password Updated',
        description: 'Your account password has been changed.',
      });
      router.push('/dashboard');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <p className="label-tracked text-[#C4B5FD]">Security Update</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F8FAFC]">
          Set New Password
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Choose a strong password of at least 8 characters.
        </p>
      </div>

      <ConfigNotice configured={configured} />

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#FCA5A5]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="New Password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Input
          label="Confirm New Password"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
        />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Update Password
        </Button>
      </form>
    </Card>
  );
}
