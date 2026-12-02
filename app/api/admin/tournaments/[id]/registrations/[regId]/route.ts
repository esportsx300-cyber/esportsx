import { NextRequest, NextResponse } from 'next/server';
import { requireApiStaff } from '@/lib/auth/guards';
import { getAdminReader, writeAuditLog } from '@/lib/data/admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { verifySameOrigin } from '@/lib/rate-limit';
import { adminRegistrationActionSchema } from '@/lib/validators/admin';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; regId: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const auth = await requireApiStaff(['admin', 'organizer', 'moderator']);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: tournamentId, regId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = adminRegistrationActionSchema.safeParse(body);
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

  const { data: reg } = await db
    .from('tournament_registrations')
    .select('*, tournament:tournaments(title, slug)')
    .eq('id', regId)
    .eq('tournament_id', tournamentId)
    .maybeSingle();

  if (!reg) {
    return NextResponse.json({ error: 'Registration not found.' }, { status: 404 });
  }

  const nextStatus =
    parsed.data.action === 'approve'
      ? 'approved'
      : parsed.data.action === 'reject'
        ? 'rejected'
        : 'cancelled';

  const { data: updated, error } = await db
    .from('tournament_registrations')
    .update({
      status: nextStatus,
      rejection_reason:
        nextStatus === 'rejected' ? parsed.data.rejection_reason || null : null,
      reviewed_by: auth.ctx.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', regId)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.profile.role,
    action: `registration_${parsed.data.action}`,
    entityType: 'tournament_registration',
    entityId: regId,
    details: {
      tournament_id: tournamentId,
      previous_status: reg.status,
      next_status: nextStatus,
      reason: parsed.data.rejection_reason ?? null,
    },
  });

  const admin = createAdminSupabaseClient();
  const tournamentMeta = reg.tournament as { title?: string; slug?: string } | null;
  if (admin) {
    await admin.from('notifications').insert({
      user_id: reg.user_id,
      type: 'registration',
      title: `Registration ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
      message:
        nextStatus === 'rejected' && parsed.data.rejection_reason
          ? `Your entry for "${tournamentMeta?.title ?? 'Tournament'}" was rejected: ${parsed.data.rejection_reason}`
          : `Your entry for "${tournamentMeta?.title ?? 'Tournament'}" is now ${nextStatus}.`,
      link_url: tournamentMeta?.slug ? `/tournaments/${tournamentMeta.slug}` : '/dashboard',
    });
  }

  return NextResponse.json({ registration: updated });
}
