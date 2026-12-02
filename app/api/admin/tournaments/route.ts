import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminTournamentSchema } from '@/lib/validators/admin';
import { slugify } from '@/lib/utils';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin', 'organizer']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminTournamentSchema.safeParse(body);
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

  const baseSlug = parsed.data.slug || slugify(parsed.data.title) || `tournament-${Date.now()}`;
  let slug = baseSlug;
  const { data: existing } = await db
    .from('tournaments')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();

  if (existing) {
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const { data: tournament, error } = await db
    .from('tournaments')
    .insert({
      title: parsed.data.title,
      slug,
      game_id: parsed.data.game_id,
      created_by: auth.ctx.userId,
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
    .select('*, game:games(*)')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'create_tournament',
    entityType: 'tournament',
    entityId: tournament.id,
    details: { title: tournament.title, status: tournament.status },
  });

  return NextResponse.json({ tournament }, { status: 201 });
}
