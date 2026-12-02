import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminNewsSchema } from '@/lib/validators/admin';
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

  const parsed = adminNewsSchema.safeParse(body);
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

  const baseSlug = parsed.data.slug || slugify(parsed.data.title) || `news-${Date.now()}`;
  let slug = baseSlug;
  const { data: existing } = await db
    .from('news_posts')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  if (existing) {
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const { data: post, error } = await db
    .from('news_posts')
    .insert({
      title: parsed.data.title,
      slug,
      category: parsed.data.category,
      summary: parsed.data.summary,
      content: parsed.data.content,
      cover_url: parsed.data.cover_url || null,
      status: parsed.data.status,
      author_id: auth.ctx.userId,
      published_at:
        parsed.data.status === 'published' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'create_news_post',
    entityType: 'news_post',
    entityId: post.id,
    details: { title: post.title, status: post.status },
  });

  return NextResponse.json({ post }, { status: 201 });
}
