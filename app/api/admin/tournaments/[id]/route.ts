import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminTournamentSchema } from '@/lib/validators/admin';

export async function PATCH(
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

  // Allow lifecycle status-only patch OR full validated edit
  if (
    Object.keys(body).length === 1 &&
    typeof body.status === 'string' &&
    ['draft', 'published', 'closed', 'live', 'completed', 'archived', 'cancelled'].includes(
      body.status
    )
  ) {
    const { data: tournament, error } = await db
      .from('tournaments')
      .update({ status: body.status })
      .eq('id', id)
      .select('*, game:games(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      actorId: auth.ctx.userId,
      actorRole: auth.ctx.profile.role,
      action: `tournament_status_${body.status}`,
      entityType: 'tournament',
      entityId: id,
      details: { status: body.status },
    });

    return NextResponse.json({ tournament });
  }

  const parsed = adminTournamentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const nextSlug = parsed.data.slug?.trim();
  if (nextSlug) {
    const { data: slugConflict } = await db
      .from('tournaments')
      .select('id')
      .eq('slug', nextSlug)
      .neq('id', id)
      .maybeSingle();
    if (slugConflict) {
      return NextResponse.json(
        { error: 'Another tournament already uses that URL slug.' },
        { status: 409 }
      );
    }
  }

  const { data: tournament, error } = await db
    .from('tournaments')
    .update({
      title: parsed.data.title,
      ...(nextSlug ? { slug: nextSlug } : {}),
      game_id: parsed.data.game_id,
      description: parsed.data.description,
      rules: parsed.data.rules,
      banner_url: parsed.data.banner_url || null,
      format: parsed.data.format,
      registration_type: parsed.data.registration_type,
      team_size: parsed.data.team_size,
      eligibility: parsed.data.eligibility || null,
      prize_pool: parsed.data.prize_pool,
      prize_distribution: parsed.data.prize_distribution,
      registration_deadline: new Date(parsed.data.registration_deadline).toISOString(),
      starts_at: new Date(parsed.data.starts_at).toISOString(),
      ends_at: new Date(parsed.data.ends_at).toISOString(),
      max_slots: parsed.data.max_slots,
      requires_approval: parsed.data.requires_approval,
      status: parsed.data.status,
      is_featured: parsed.data.is_featured,
    })
    .eq('id', id)
    .select('*, game:games(*)')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'update_tournament',
    entityType: 'tournament',
    entityId: id,
    details: { title: tournament.title, status: tournament.status },
  });

  return NextResponse.json({ tournament });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const db = await getAdminReader();
  if (!db) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  const { data: existing } = await db
    .from('tournaments')
    .select('title')
    .eq('id', id)
    .maybeSingle();

  const { error } = await db.from('tournaments').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'delete_tournament',
    entityType: 'tournament',
    entityId: id,
    details: { title: existing?.title },
  });

  return NextResponse.json({ ok: true });
}
