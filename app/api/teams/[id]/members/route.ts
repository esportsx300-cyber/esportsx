import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { verifySameOrigin } from '@/lib/rate-limit';
import { updateMemberRoleSchema } from '@/lib/validators/teams';

export async function PATCH(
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

  const { id: teamId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = updateMemberRoleSchema.safeParse(body);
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

  const { data: team } = await supabase
    .from('teams')
    .select('id, captain_id')
    .eq('id', teamId)
    .maybeSingle();

  if (!team) {
    return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
  }

  if (team.captain_id !== auth.ctx.userId) {
    return NextResponse.json(
      { error: 'Only the team captain can change member roles.' },
      { status: 403 }
    );
  }

  if (parsed.data.userId === team.captain_id) {
    return NextResponse.json(
      { error: 'Use ownership transfer to reassign the captain role.' },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from('team_members')
    .update({ role: parsed.data.role })
    .eq('team_id', teamId)
    .eq('user_id', parsed.data.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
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

  const { id: teamId } = await context.params;
  const targetUserId = req.nextUrl.searchParams.get('userId');
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  // Self-leave path via transactional RPC (enforces captain cannot leave without transfer/delete)
  if (!targetUserId || targetUserId === auth.ctx.userId) {
    const { error } = await supabase.rpc('leave_team_safely', {
      p_team_id: teamId,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  // Leader removing another member
  const { data: myMembership } = await supabase
    .from('team_members')
    .select('role')
    .eq('team_id', teamId)
    .eq('user_id', auth.ctx.userId)
    .maybeSingle();

  if (!myMembership || !['captain', 'co_captain'].includes(myMembership.role)) {
    return NextResponse.json(
      { error: 'Only captains or co-captains can remove roster members.' },
      { status: 403 }
    );
  }

  const { data: targetMembership } = await supabase
    .from('team_members')
    .select('role')
    .eq('team_id', teamId)
    .eq('user_id', targetUserId)
    .maybeSingle();

  if (!targetMembership) {
    return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
  }

  if (targetMembership.role === 'captain') {
    return NextResponse.json(
      { error: 'Cannot remove the team captain.' },
      { status: 400 }
    );
  }

  if (myMembership.role === 'co_captain' && targetMembership.role === 'co_captain') {
    return NextResponse.json(
      { error: 'Co-captains cannot remove other co-captains.' },
      { status: 403 }
    );
  }

  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('user_id', targetUserId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
