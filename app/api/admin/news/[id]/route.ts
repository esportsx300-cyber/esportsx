import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminNewsSchema } from '@/lib/validators/admin';

export async function PATCH(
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

  if (
    Object.keys(body).length === 1 &&
    typeof body.status === 'string' &&
    ['draft', 'published', 'unpublished'].includes(body.status)
  ) {
    const { data: post, error } = await db
      .from('news_posts')
      .update({
        status: body.status,
        published_at:
          body.status === 'published' ? new Date().toISOString() : undefined,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await writeAuditLog({
      actorId: auth.ctx.userId,
      actorRole: auth.ctx.profile.role,
      action: `news_status_${body.status}`,
      entityType: 'news_post',
      entityId: id,
    });

    return NextResponse.json({ post });
  }

  const parsed = adminNewsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const { data: post, error } = await db
    .from('news_posts')
    .update({
      title: parsed.data.title,
      category: parsed.data.category,
      summary: parsed.data.summary,
      content: parsed.data.content,
      cover_url: parsed.data.cover_url || null,
      status: parsed.data.status,
      published_at:
        parsed.data.status === 'published' ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'update_news_post',
    entityType: 'news_post',
    entityId: id,
    details: { title: post.title, status: post.status },
  });

  return NextResponse.json({ post });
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

  const { error } = await db.from('news_posts').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: 'delete_news_post',
    entityType: 'news_post',
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
