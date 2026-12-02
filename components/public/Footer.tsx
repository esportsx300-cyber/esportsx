import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

const PLATFORM_LINKS = [
  { href: '/tournaments', label: 'Tournaments' },
  { href: '/games', label: 'Games Directory' },
  { href: '/matches', label: 'Match Center' },
  { href: '/leaderboards', label: 'Leaderboards' },
  { href: '/news', label: 'News & Updates' },
];

const GAME_LINKS = [
  { href: '/games/bgmi', label: 'BGMI' },
  { href: '/games/valorant', label: 'Valorant' },
  { href: '/games/counter-strike-2', label: 'Counter-Strike 2' },
  { href: '/games/free-fire', label: 'Free Fire' },
  { href: '/games/call-of-duty', label: 'Call of Duty' },
  { href: '/games/league-of-legends', label: 'League of Legends' },
  { href: '/games/rocket-league', label: 'Rocket League' },
  { href: '/games/apex-legends', label: 'Apex Legends' },
  { href: '/games/fortnite', label: 'Fortnite' },
];

const SUPPORT_LINKS = [
  { href: '/about', label: 'About E-SPORT X' },
  { href: '/contact', label: 'Contact & Help' },
  { href: '/rules', label: 'Official Rules' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.08] bg-[#09090D]">
      <div className="esx-container py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-[#A1A1AA]">
              Structured competitive gaming arena for verified brackets, team rosters,
              official match reporting, and transparent seasonal rankings.
            </p>
          </div>

          <div>
            <h2 className="label-tracked text-[#F8FAFC]">Platform</h2>
            <ul className="mt-4 space-y-2.5">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[32px] items-center text-sm text-[#A1A1AA] transition-colors hover:text-[#F8FAFC]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="label-tracked text-[#F8FAFC]">Featured Titles</h2>
            <ul className="mt-4 space-y-2.5">
              {GAME_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[32px] items-center text-sm text-[#A1A1AA] transition-colors hover:text-[#F8FAFC]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="label-tracked text-[#F8FAFC]">Trust & Support</h2>
            <ul className="mt-4 space-y-2.5">
              {SUPPORT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[32px] items-center text-sm text-[#A1A1AA] transition-colors hover:text-[#F8FAFC]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs text-[#A1A1AA] sm:flex-row sm:items-center">
          <p>© 2026 E-SPORT X Competitive Platform. All rights reserved.</p>
          <p className="tabular-nums">Verified Rules • Transactional Brackets • Fair Play</p>
        </div>
      </div>
    </footer>
  );
}
