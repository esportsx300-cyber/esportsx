import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/auth/guards';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp, verifySameOrigin } from '@/lib/rate-limit';
import {
  privacySettingsSchema,
  profileUpdateSchema,
} from '@/lib/validators/profile';

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`profile:${auth.ctx.userId}:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many profile updates. Slow down.' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase unavailable.' }, { status: 503 });
  }

  if (body.mode === 'privacy') {
    const parsedPrivacy = privacySettingsSchema.safeParse(body.privacy_settings);
    if (!parsedPrivacy.success) {
      return NextResponse.json(
        { error: parsedPrivacy.error.issues[0]?.message || 'Invalid privacy settings.' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('profiles')
      .update({ privacy_settings: parsedPrivacy.data })
      .eq('id', auth.ctx.userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, privacy_settings: parsedPrivacy.data });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || 'Validation failed.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const usernameClean = parsed.data.username.toLowerCase();

  // Check username uniqueness explicitly for clearer feedback
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', usernameClean)
    .neq('id', auth.ctx.userId)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: 'That username is already claimed by another competitor.' },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      username: usernameClean,
      full_name: parsed.data.full_name || null,
      gamer_tag: parsed.data.gamer_tag,
      bio: parsed.data.bio || null,
      avatar_url: parsed.data.avatar_url || null,
      favorite_games: parsed.data.favorite_games ?? [],
    })
    .eq('id', auth.ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
