import { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Gamepad2,
  Newspaper,
  Swords,
  Trophy,
} from 'lucide-react';
import { Hero } from '@/components/public/Hero';
import { TournamentCard } from '@/components/public/TournamentCard';
import { MatchCard } from '@/components/public/MatchCard';
import { GameCard } from '@/components/public/GameCard';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardGridSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { ScrollReveal } from '@/components/ui/MotionProvider';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  getActiveGames,
  getFeaturedTournaments,
  getLeaderboard,
  getMatchesList,
  getPublishedNews,
  getSessionSummary,
} from '@/lib/data/public';
import { formatDate, formatNewsCategoryLabel } from '@/lib/utils';

async function HeroSection() {
  const [session, games] = await Promise.all([getSessionSummary(), getActiveGames()]);
  return <Hero isAuthenticated={Boolean(session)} games={games} />;
}

async function FeaturedTournamentsSection() {
  const tournaments = await getFeaturedTournaments(6);
  if (tournaments.length === 0) {
    return (
      <EmptyState
        icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
        title="No published tournaments yet"
        description="Upcoming competitions, bracket schedules, and registration slots will appear here as soon as organizers publish an event."
        ctaLabel="View Games Directory"
        ctaHref="/games"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {tournaments.map((tournament, idx) => (
        <TournamentCard
          key={tournament.id}
          tournament={tournament}
          preloadImage={idx < 3}
        />
      ))}
    </div>
  );
}

async function UpcomingMatchesSection() {
  const matches = await getMatchesList({ limit: 4 });
  if (matches.length === 0) {
    return (
      <EmptyState
        icon={<Swords className="h-6 w-6" aria-hidden="true" />}
        title="No scheduled matches yet"
        description="Live and scheduled competitive matches from active brackets will populate here automatically."
        ctaLabel="Explore Tournaments"
        ctaHref="/tournaments"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {matches.map((match) => (
        <MatchCard key={match.id} match={match} />
      ))}
    </div>
  );
}

async function PopularGamesSection() {
  const games = await getActiveGames();
  if (games.length === 0) {
    return (
      <EmptyState
        icon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
        title="No active titles configured"
        description="Supported competitive game titles will appear here once catalog entries are seeded or created in the admin console."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {games.slice(0, 9).map((game, idx) => (
        <GameCard key={game.id} game={game} preloadImage={idx < 3} />
      ))}
    </div>
  );
}

async function LeaderboardPreviewSection() {
  const topPlayers = await getLeaderboard({
    entity: 'player',
    window: 'overall',
    limit: 5,
  });

  return (
    <LeaderboardTable
      entries={topPlayers}
      caption="Top ranked competitive players overall"
    />
  );
}

async function AnnouncementsSection() {
  const posts = await getPublishedNews({ limit: 3 });
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<Newspaper className="h-6 w-6" aria-hidden="true" />}
        title="No announcements published yet"
        description="Official rules advisories, tournament updates, and platform news will be posted here."
        ctaLabel="Contact Support"
        ctaHref="/contact"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <Card interactive padding="none" key={post.id} className="flex h-full flex-col overflow-hidden">
          <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.08] bg-[#14141B]">
            <SafeImage
              src={post.cover_url || '/images/games/default-news.svg'}
              fallbackSrc="/images/games/default-news.svg"
              alt={post.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-1 flex-col p-6">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="purple">{formatNewsCategoryLabel(post.category)}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDate(post.published_at || post.created_at)}
              </span>
            </div>
            <h3 className="mt-3 font-display text-lg font-semibold text-[#F8FAFC] line-clamp-2">
              <Link href={`/news/${post.slug}`} className="hover:text-[#C4B5FD]">
                {post.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-[#A1A1AA] line-clamp-3">{post.summary}</p>
            <div className="mt-auto pt-4">
              <Link
                href={`/news/${post.slug}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Read Update <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<Hero isAuthenticated={false} />}>
        <HeroSection />
      </Suspense>

      <section className="esx-section border-b border-white/[0.06]">
        <div className="esx-container">
          <ScrollReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-tracked text-[#C4B5FD]">Competitive Circuits</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-[36px] font-bold text-[#F8FAFC]">
                  Featured Tournaments
                </h2>
              </div>
              <Link
                href="/tournaments"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Browse All Tournaments <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <Suspense fallback={<CardGridSkeleton count={3} />}>
            <FeaturedTournamentsSection />
          </Suspense>
        </div>
      </section>

      <section className="esx-section border-b border-white/[0.06] bg-[#14141B]/35">
        <div className="esx-container">
          <ScrollReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-tracked text-[#93C5FD]">Live & Scheduled</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-[36px] font-bold text-[#F8FAFC]">
                  Match Center Feed
                </h2>
              </div>
              <Link
                href="/matches"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Open Match Center <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <Suspense fallback={<CardGridSkeleton count={2} />}>
            <UpcomingMatchesSection />
          </Suspense>
        </div>
      </section>

      <section className="esx-section border-b border-white/[0.06]">
        <div className="esx-container">
          <ScrollReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-tracked text-[#C4B5FD]">Supported Titles</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-[36px] font-bold text-[#F8FAFC]">
                  Popular Games
                </h2>
              </div>
              <Link
                href="/games"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                All Games <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <Suspense fallback={<CardGridSkeleton count={3} />}>
            <PopularGamesSection />
          </Suspense>
        </div>
      </section>

      <section className="esx-section border-b border-white/[0.06] bg-[#14141B]/35">
        <div className="esx-container">
          <ScrollReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-tracked text-[#93C5FD]">Verified Standings</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-[36px] font-bold text-[#F8FAFC]">
                  Top Ranked Competitors
                </h2>
              </div>
              <Link
                href="/leaderboards"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                Full Leaderboards <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <Suspense fallback={<TableSkeleton rows={5} cols={6} />}>
            <LeaderboardPreviewSection />
          </Suspense>
        </div>
      </section>

      <section className="esx-section">
        <div className="esx-container">
          <ScrollReveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-tracked text-[#C4B5FD]">Platform Dispatches</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl md:text-[36px] font-bold text-[#F8FAFC]">
                  Latest Announcements
                </h2>
              </div>
              <Link
                href="/news"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
              >
                All News <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <Suspense fallback={<CardGridSkeleton count={3} />}>
            <AnnouncementsSection />
          </Suspense>
        </div>
      </section>
    </>
  );
}
