'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock, Save } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { resetPasswordSchema } from '@/lib/validators/auth';
import type { PrivacySettings } from '@/types/database';

export function SettingsClient({
  initialPrivacy,
  email,
}: {
  initialPrivacy: PrivacySettings;
  email: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [showStats, setShowStats] = useState(initialPrivacy.show_stats !== false);
  const [showHistory, setShowHistory] = useState(
    initialPrivacy.show_history !== false
  );
  const [allowInvites, setAllowInvites] = useState(
    initialPrivacy.allow_team_invites !== false
  );
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrivacy(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'privacy',
          privacy_settings: {
            show_stats: showStats,
            show_history: showHistory,
            allow_team_invites: allowInvites,
          },
        }),
      });
      if (!res.ok) {
        toast({ variant: 'error', title: 'Failed to update privacy settings' });
        return;
      }
      toast({
        variant: 'success',
        title: 'Privacy Updated',
        description: 'Your public profile visibility preferences are saved.',
      });
      router.refresh();
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErrors({});
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'form');
        if (!next[k]) next[k] = issue.message;
      }
      setPwErrors(next);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    setSavingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });
      if (error) {
        toast({
          variant: 'error',
          title: 'Password update failed',
          description: error.message,
        });
        return;
      }
      setPassword('');
      setConfirmPassword('');
      toast({
        variant: 'success',
        title: 'Password Changed',
        description: 'Your account password has been updated.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-8">
      <Card padding="lg" className="space-y-6">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-[#7C3AED] mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
              Privacy Controls
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Control what appears on your public competitor profile and whether teams can invite you. Your account email ({email}) is always private.
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePrivacy} className="space-y-4">
          <label className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#14141B] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={showStats}
              onChange={(e) => setShowStats(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#7C3AED]"
            />
            <div>
              <span className="block text-sm font-semibold text-[#F8FAFC]">
                Display Competitive Stats & Ranking Publicly
              </span>
              <span className="block text-xs text-[#A1A1AA]">
                Shows your points, verified wins, and rank on public leaderboards and your profile page.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#14141B] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={showHistory}
              onChange={(e) => setShowHistory(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#7C3AED]"
            />
            <div>
              <span className="block text-sm font-semibold text-[#F8FAFC]">
                Display Tournament History Publicly
              </span>
              <span className="block text-xs text-[#A1A1AA]">
                Lists your approved competitive tournament entries on your public profile.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#14141B] p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={allowInvites}
              onChange={(e) => setAllowInvites(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#7C3AED]"
            />
            <div>
              <span className="block text-sm font-semibold text-[#F8FAFC]">
                Allow Incoming Team Invitations
              </span>
              <span className="block text-xs text-[#A1A1AA]">
                Allows team captains and co-captains to send roster invitations to your handle.
              </span>
            </div>
          </label>

          <Button type="submit" variant="primary" loading={savingPrivacy}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Privacy Preferences
          </Button>
        </form>
      </Card>

      <Card padding="lg" className="space-y-6">
        <div className="flex items-start gap-3">
          <KeyRound className="h-5 w-5 text-[#3B82F6] mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
              Update Password
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Set a new strong password for your E-SPORT X account.
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdatePassword} noValidate className="space-y-4 max-w-md">
          <Input
            label="New Password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={pwErrors.password}
          />
          <Input
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={pwErrors.confirmPassword}
          />
          <Button type="submit" variant="secondary" loading={savingPw}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
