import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin', 'organizer', 'moderator']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const db = await getAdminReader();
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const updates: Record<string, unknown> = { updated_by: auth.ctx.userId };
  if (typeof body.scheduled_at === 'string' && body.scheduled_at) {
    const parsedDate = new Date(body.scheduled_at);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid scheduled date.' }, { status: 400 });
    }
    updates.scheduled_at = parsedDate.toISOString();
  }
  if (
    typeof body.status === 'string' &&
    ['scheduled', 'live', 'completed', 'cancelled'].includes(body.status)
  ) {
    updates.status = body.status;
  }
  if (typeof body.stage_name === 'string' && body.stage_name.trim()) {
    updates.stage_name = body.stage_name.trim();
  }
  if (body.participant_a_reg_id !== undefined) {
    updates.participant_a_reg_id = body.participant_a_reg_id || null;
  }
  if (body.participant_b_reg_id !== undefined) {
    updates.participant_b_reg_id = body.participant_b_reg_id || null;
  }
  if (
    updates.participant_a_reg_id &&
    updates.participant_b_reg_id &&
    updates.participant_a_reg_id === updates.participant_b_reg_id
  ) {
    return NextResponse.json(
      { error: 'Participant A and Participant B cannot be the same entry.' },
      { status: 400 }
    );
  }

  const { data: match, error } = await db
    .from('matches')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'update_match_schedule',
    entityType: 'match',
    entityId: id,
    details: updates,
  });

  return NextResponse.json({ match });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin', 'organizer']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const db = await getAdminReader();
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const { error } = await db.from('matches').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'delete_match',
    entityType: 'match',
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
