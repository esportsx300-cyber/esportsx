import { NextRequest, NextResponse } from 'next/server';
import { getLeaderboard } from '@/lib/data/public';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const entity = sp.get('entity') === 'team' ? 'team' : 'player';
  const windowParam = sp.get('window');
  const windowType =
    windowParam === 'weekly' || windowParam === 'monthly' ? windowParam : 'overall';
  const gameSlug = sp.get('game') ?? 'all';
  const search = sp.get('q') ?? '';
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') ?? '50') || 50));

  const entries = await getLeaderboard({
    entity,
    window: windowType,
    gameSlug,
    search,
    limit,
  });

  return NextResponse.json({
    entity,
    window: windowType,
    game: gameSlug,
    entries,
  });
}
