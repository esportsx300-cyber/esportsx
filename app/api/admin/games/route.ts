import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminGameSchema } from '@/lib/validators/admin';
import { slugify } from '@/lib/utils';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminGameSchema.safeParse(body);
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

  const slug = parsed.data.slug || slugify(parsed.data.name);

  const { data: game, error } = await db
    .from('games')
    .insert({
      name: parsed.data.name,
      slug,
      short_code: parsed.data.short_code.toUpperCase(),
      genre: parsed.data.genre,
      description: parsed.data.description,
      game_info: parsed.data.game_info || null,
      cover_url: parsed.data.cover_url || null,
      icon_url: parsed.data.icon_url || null,
      default_team_size: parsed.data.default_team_size,
      supported_formats: parsed.data.supported_formats,
      is_active: parsed.data.is_active,
      sort_order: parsed.data.sort_order,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'create_game',
    entityType: 'game',
    entityId: game.id,
    details: { name: game.name, slug: game.slug },
  });

  return NextResponse.json({ game }, { status: 201 });
}
