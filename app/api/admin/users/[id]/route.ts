import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminUserUpdateSchema } from '@/lib/validators/admin';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  // Strictly admin-only for role and account moderation
  const auth = await requireApiStaff(['admin']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: targetUserId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminUserUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  if (targetUserId === auth.ctx.userId) {
    if (parsed.data.role && parsed.data.role !== 'admin') {
      return NextResponse.json(
        { error: 'Administrators cannot demote their own role.' },
        { status: 400 }
      );
    }
    if (parsed.data.account_status && parsed.data.account_status !== 'active') {
      return NextResponse.json(
        { error: 'Administrators cannot suspend or ban their own account.' },
        { status: 400 }
      );
    }
  }

  const adminClient = createAdminSupabaseClient();
  const db = adminClient ?? (await getAdminReader());
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const { data: before } = await db
    .from('profiles')
    .select('id, username, role, account_status')
    .eq('id', targetUserId)
    .maybeSingle();

  if (!before) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.role) updates.role = parsed.data.role;
  if (parsed.data.account_status) updates.account_status = parsed.data.account_status;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No changes provided.' }, { status: 400 });
  }

  const { data: updated, error } = await db
    .from('profiles')
    .update(updates)
    .eq('id', targetUserId)
    .select('id, username, role, account_status')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'moderate_user',
    entityType: 'profile',
    entityId: targetUserId,
    details: {
      username: before.username,
      previous: { role: before.role, account_status: before.account_status },
      updated: updates,
    },
  });

  if (adminClient) {
    await adminClient.from('notifications').insert({
      user_id: targetUserId,
      type: 'account',
      title: 'Account Permissions Updated',
      message: `An administrator updated your account status (${updated.account_status}) or role (${updated.role}).`,
      link_url: '/dashboard/settings',
    });
  }

  return NextResponse.json({ profile: updated });
}
