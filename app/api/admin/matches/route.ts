import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminMatchCreateSchema } from '@/lib/validators/admin';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin', 'organizer', 'moderator']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminMatchCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const db = await getAdminReader();
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const { data: tournament } = await db
    .from('tournaments')
    .select('id, title, game_id')
    .eq('id', parsed.data.tournament_id)
    .maybeSingle();

  if (!tournament) {
    return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
  }

  const { data: match, error } = await db
    .from('matches')
    .insert({
      tournament_id: tournament.id,
      game_id: tournament.game_id,
      round_number: parsed.data.round_number,
      match_number: parsed.data.match_number,
      stage_name: parsed.data.stage_name,
      participant_a_reg_id: parsed.data.participant_a_reg_id || null,
      participant_b_reg_id: parsed.data.participant_b_reg_id || null,
      scheduled_at: new Date(parsed.data.scheduled_at).toISOString(),
      status: parsed.data.status,
      updated_by: auth.ctx.userId,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'create_match',
    entityType: 'match',
    entityId: match.id,
    details: {
      tournament_id: tournament.id,
      stage_name: parsed.data.stage_name,
      round_number: parsed.data.round_number,
    },
  });

  // Notify assigned participants if admin client is available
  const admin = createAdminSupabaseClient();
  const regIds = [
    parsed.data.participant_a_reg_id,
    parsed.data.participant_b_reg_id,
  ].filter((x): x is string => Boolean(x));

  if (admin && regIds.length > 0) {
    const { data: regs } = await admin
      .from('tournament_registrations')
      .select('user_id')
      .in('id', regIds);

    for (const r of regs ?? []) {
      await admin.from('notifications').insert({
        user_id: r.user_id,
        type: 'match_schedule',
        title: `Match Scheduled — ${tournament.title}`,
        message: `Your ${parsed.data.stage_name} match is scheduled.`,
        link_url: `/matches/${match.id}`,
      });
    }
  }

  return NextResponse.json({ match }, { status: 201 });
}
