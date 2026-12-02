import Link from 'next/link';
import { ArrowRight, Gamepad2, ShieldCheck, Sparkles, Trophy, Users } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { PageReveal } from '@/components/ui/MotionProvider';
import { getFallbackGameCover } from '@/lib/utils';
import type { Game } from '@/types/database';

export function Hero({
  isAuthenticated,
  games = [],
}: {
  isAuthenticated: boolean;
  games?: Game[];
}) {
  const featuredGame = games.find((g) => g.slug === 'bgmi') ?? games[0] ?? null;
  const secondaryGames = games.filter((g) => g.id !== featuredGame?.id).slice(0, 4);

  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#09090D]">
      {/* Atmospheric Esports Stage Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <SafeImage
          src="/images/hero-arena.jpg"
          fallbackSrc="/images/games/default-tournament.svg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover object-center opacity-45"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, #09090D 0%, rgba(9, 9, 13, 0.92) 48%, rgba(9, 9, 13, 0.65) 100%), linear-gradient(180deg, rgba(9, 9, 13, 0.45) 0%, transparent 45%, #09090D 100%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-75"
          style={{
            backgroundImage:
              'radial-gradient(50% 50% at 80% 15%, rgba(124, 58, 237, 0.25), transparent 70%), radial-gradient(35% 35% at 15% 80%, rgba(59, 130, 246, 0.14), transparent 70%)',
          }}
        />
      </div>

      <div className="esx-container relative py-12 sm:py-16 lg:py-22">
        <div
          className={
            featuredGame
              ? 'grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12'
              : 'max-w-3xl'
          }
        >
          <PageReveal className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#7C3AED]/40 bg-[#14141B]/90 px-3.5 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase text-[#C4B5FD] backdrop-blur-md">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
              </span>
              <span>Verified Competitive Infrastructure</span>
            </div>

            <h1 className="font-display text-[clamp(2rem,1.25rem+2.6vw,3.75rem)] font-bold tracking-[-0.025em] text-[#F8FAFC]">
              Compete with structure.{' '}
              <span className="bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#60A5FA] bg-clip-text text-transparent">
                Win on official record.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-[1.65] text-[#A1A1AA] sm:text-lg">
              E-SPORT X unifies verified tournament brackets, squad roster verification,
              live match centers, and auditable seasonal leaderboards inside one
              high-trust competitive arena.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <ButtonLink href="/tournaments" variant="primary" size="lg" className="w-full sm:w-auto">
                <span>Browse Tournaments</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink
                href={isAuthenticated ? '/dashboard' : '/auth/signup'}
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto backdrop-blur-md"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Join Arena'}
              </ButtonLink>
            </div>
          </PageReveal>

          {featuredGame && (
            <div className="rounded-2xl border border-white/[0.12] bg-[#14141B]/85 p-4 sm:p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
                  <span className="label-tracked text-[#F8FAFC]">Featured Game Arenas</span>
                </div>
                <Link
                  href="/games"
                  className="text-xs font-medium text-[#C4B5FD] hover:text-[#F8FAFC]"
                >
                  All {games.length} Titles
                </Link>
              </div>

              <Link
                href={`/games/${featuredGame.slug}`}
                className="group relative block overflow-hidden rounded-xl border border-white/10 bg-[#09090D]"
              >
                <div className="relative aspect-video w-full overflow-hidden">
                  <SafeImage
                    src={featuredGame.cover_url || getFallbackGameCover(featuredGame.slug)}
                    fallbackSrc={getFallbackGameCover(featuredGame.slug)}
                    alt={featuredGame.name}
                    fill
                    preload
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/35 to-transparent"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <Badge variant="purple">{featuredGame.genre}</Badge>
                    <Badge variant="blue">{featuredGame.short_code}</Badge>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-[#F8FAFC] group-hover:text-[#C4B5FD]">
                        <GameSymbol slug={featuredGame.slug} className="h-5 w-5" />
                        <span>{featuredGame.name}</span>
                      </p>
                      <p className="text-xs text-[#A1A1AA] line-clamp-1">
                        {featuredGame.description}
                      </p>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#14141B]/90 text-[#F8FAFC] group-hover:border-[#7C3AED] group-hover:bg-[#7C3AED]">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>

              {secondaryGames.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {secondaryGames.map((g) => {
                    const thumb = g.cover_url || getFallbackGameCover(g.slug);
                    return (
                      <Link
                        key={g.id}
                        href={`/games/${g.slug}`}
                        className="group relative overflow-hidden rounded-lg border border-white/10 bg-[#1B1B24] p-1.5 transition-colors hover:border-[#7C3AED]/60"
                      >
                        <div className="relative aspect-video w-full overflow-hidden rounded">
                          <SafeImage
                            src={thumb}
                            fallbackSrc={getFallbackGameCover(g.slug)}
                            alt={g.name}
                            fill
                            sizes="120px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-1.5 flex items-center justify-center gap-1 truncate text-[11px] font-semibold text-[#F8FAFC] group-hover:text-[#C4B5FD]">
                          <GameSymbol slug={g.slug} className="h-3 w-3" />
                          <span className="truncate">{g.name}</span>
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:mt-14">
          <div className="rounded-xl border border-white/[0.08] bg-[#14141B]/90 p-5 backdrop-blur-md transition-colors hover:border-[#7C3AED]/35">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED]/15 text-[#C4B5FD]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Verified Rules & Slots
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
              Atomic slot locks, eligibility enforcement, and transparent prize splits before check-in.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#14141B]/90 p-5 backdrop-blur-md transition-colors hover:border-[#3B82F6]/35">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#93C5FD]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Squad Roster Control
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
              Captainship handoffs, verified game IDs, and locked tournament roster snapshots.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#14141B]/90 p-5 backdrop-blur-md transition-colors hover:border-[#10B981]/35">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#6EE7B7]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Audited Leaderboards
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
              Official match outcomes feed overall, weekly, and monthly player and team rankings.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HeroPlaceholderBadge() {
  return <Gamepad2 className="h-4 w-4" aria-hidden="true" />;
}
