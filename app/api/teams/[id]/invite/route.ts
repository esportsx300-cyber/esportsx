import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOrigin } from '@/lib/rate-limit';
import { invitePlayerSchema } from '@/lib/validators/teams';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`teams:invite:${auth.ctx.userId}:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded for invitations.' }, { status: 429 });
  }

  const { id: teamId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = invitePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  // Verify caller is captain or co_captain
  const { data: membership } = await supabase
    .from('team_members')
    .select('role')
    .eq('team_id', teamId)
    .eq('user_id', auth.ctx.userId)
    .maybeSingle();

  if (!membership || !['captain', 'co_captain'].includes(membership.role)) {
    return NextResponse.json(
      { error: 'Only captains or co-captains can invite players.' },
      { status: 403 }
    );
  }

  const { data: team } = await supabase
    .from('teams')
    .select('id, name, tag')
    .eq('id', teamId)
    .maybeSingle();

  if (!team) {
    return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
  }

  const cleanIdent = parsed.data.identifier.replace(/^@/, '').trim();
  const { data: byUsername } = await supabase
    .from('profiles')
    .select('id, username, gamer_tag, account_status, privacy_settings')
    .ilike('username', cleanIdent)
    .limit(1)
    .maybeSingle();

  const targetProfile =
    byUsername ??
    (
      await supabase
        .from('profiles')
        .select('id, username, gamer_tag, account_status, privacy_settings')
        .ilike('gamer_tag', cleanIdent)
        .limit(1)
        .maybeSingle()
    ).data;

  if (!targetProfile) {
    return NextResponse.json(
      { error: `No player found matching "${parsed.data.identifier}".` },
      { status: 404 }
    );
  }

  if (targetProfile.id === auth.ctx.userId) {
    return NextResponse.json(
      { error: 'You cannot invite yourself.' },
      { status: 400 }
    );
  }

  if (targetProfile.account_status !== 'active') {
    return NextResponse.json(
      { error: 'Target player account is not active.' },
      { status: 400 }
    );
  }

  const privacy = targetProfile.privacy_settings as { allow_team_invites?: boolean } | null;
  if (privacy?.allow_team_invites === false) {
    return NextResponse.json(
      { error: 'This player has disabled incoming team invitations.' },
      { status: 403 }
    );
  }

  const { data: alreadyMember } = await supabase
    .from('team_members')
    .select('id')
    .eq('team_id', teamId)
    .eq('user_id', targetProfile.id)
    .maybeSingle();

  if (alreadyMember) {
    return NextResponse.json(
      { error: 'This player is already on the team roster.' },
      { status: 409 }
    );
  }

  const { data: invitation, error } = await supabase
    .from('team_invitations')
    .insert({
      team_id: teamId,
      invited_user_id: targetProfile.id,
      invited_by: auth.ctx.userId,
      proposed_role: parsed.data.proposed_role,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message.includes('duplicate')
          ? 'A pending invitation already exists for this player.'
          : error.message,
      },
      { status: 400 }
    );
  }

  // Send server-side notification to invitee
  const admin = createAdminSupabaseClient();
  if (admin) {
    await admin.from('notifications').insert({
      user_id: targetProfile.id,
      type: 'team_invite',
      title: `Team Invitation from ${team.name} [${team.tag}]`,
      message: `${auth.ctx.profile.gamer_tag || auth.ctx.profile.username} invited you to join as ${parsed.data.proposed_role.replace('_', '-')}.`,
      link_url: '/dashboard/teams',
    });
  }

  return NextResponse.json({ invitation }, { status: 201 });
}
