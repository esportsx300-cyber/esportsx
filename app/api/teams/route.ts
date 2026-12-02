import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp, verifySameOrigin } from '@/lib/rate-limit';
import { createTeamSchema } from '@/lib/validators/teams';
import { slugify } from '@/lib/utils';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`teams:create:${auth.ctx.userId}:${getClientIp(req)}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many team creation attempts.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = createTeamSchema.safeParse(body);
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

  const baseSlug = slugify(parsed.data.name) || `team-${Date.now()}`;
  let candidateSlug = baseSlug;
  const { data: existingSlug } = await supabase
    .from('teams')
    .select('id')
    .eq('slug', candidateSlug)
    .maybeSingle();

  if (existingSlug) {
    candidateSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const { data: team, error } = await supabase
    .from('teams')
    .insert({
      name: parsed.data.name,
      slug: candidateSlug,
      tag: parsed.data.tag,
      primary_game_id: parsed.data.primary_game_id || null,
      description: parsed.data.description || null,
      captain_id: auth.ctx.userId,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message.includes('duplicate')
          ? 'A team with that name already exists.'
          : error.message,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ team }, { status: 201 });
}
