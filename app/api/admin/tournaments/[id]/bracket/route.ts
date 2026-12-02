import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';

export async function POST(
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

  const { id: tournamentId } = await context.params;
  const db = await getAdminReader();
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const { data: tournament } = await db
    .from('tournaments')
    .select('id, title, game_id, format, starts_at')
    .eq('id', tournamentId)
    .maybeSingle();

  if (!tournament) {
    return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
  }

  const [{ data: existingMatches }, { data: approvedRegs }] = await Promise.all([
    db.from('matches').select('id').eq('tournament_id', tournamentId),
    db
      .from('tournament_registrations')
      .select('id')
      .eq('tournament_id', tournamentId)
      .eq('status', 'approved')
      .order('created_at', { ascending: true }),
  ]);

  if (!approvedRegs || approvedRegs.length < 2) {
    return NextResponse.json(
      { error: 'At least 2 approved participants are required to initialize a bracket or standings.' },
      { status: 400 }
    );
  }

  const isStandingsFormat = ['round_robin', 'swiss', 'points'].includes(
    tournament.format
  );

  // Initialize standings rows with zeroed metrics (never invent results!)
  if (isStandingsFormat) {
    const standingsRows = approvedRegs.map((r, idx) => ({
      tournament_id: tournamentId,
      registration_id: r.id,
      matches_played: 0,
      wins: 0,
      losses: 0,
      points: 0,
      placement: idx + 1,
    }));

    const { error: stErr } = await db
      .from('tournament_standings')
      .upsert(standingsRows, { onConflict: 'tournament_id,registration_id' });

    if (stErr) {
      return NextResponse.json({ error: stErr.message }, { status: 400 });
    }
  }

  let createdMatchesCount = 0;
  if (!existingMatches || existingMatches.length === 0) {
    // Pair approved participants into Round 1 scheduled matches (all scores null, no invented results)
    const matchInserts = [];
    for (let i = 0; i < approvedRegs.length; i += 2) {
      const regA = approvedRegs[i];
      const regB = approvedRegs[i + 1] ?? null;
      matchInserts.push({
        tournament_id: tournamentId,
        game_id: tournament.game_id,
        round_number: 1,
        match_number: Math.floor(i / 2) + 1,
        stage_name: isStandingsFormat ? 'Opening Round' : 'Round 1',
        participant_a_reg_id: regA.id,
        participant_b_reg_id: regB?.id ?? null,
        scheduled_at: tournament.starts_at,
        status: 'scheduled',
        updated_by: auth.ctx.userId,
      });
    }

    if (matchInserts.length > 0) {
      const { error: mErr } = await db.from('matches').insert(matchInserts);
      if (mErr) {
        return NextResponse.json({ error: mErr.message }, { status: 400 });
      }
      createdMatchesCount = matchInserts.length;
    }
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'initialize_bracket_standings',
    entityType: 'tournament',
    entityId: tournamentId,
    details: {
      format: tournament.format,
      participants: approvedRegs.length,
      created_matches: createdMatchesCount,
    },
  });

  return NextResponse.json({
    ok: true,
    createdMatchesCount,
    standingsInitialized: isStandingsFormat,
  });
}
