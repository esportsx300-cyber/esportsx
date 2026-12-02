import type {
  MatchStatus,
  NewsCategory,
  RegistrationStatus,
  TournamentFormat,
  TournamentStatus,
} from '@/types/database';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'TBD';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return 'TBD';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date) + ' UTC';
}

export function isPastTimestamp(targetDate: string | null | undefined): boolean {
  if (!targetDate) return false;
  const target = new Date(targetDate).getTime();
  if (Number.isNaN(target)) return false;
  return target <= Date.now();
}

export function formatCountdown(targetDate: string | null | undefined, nowMs?: number): string {
  if (!targetDate) return 'TBD';
  const target = new Date(targetDate).getTime();
  if (Number.isNaN(target)) return 'TBD';
  const current = nowMs ?? Date.now();
  const diff = target - current;

  if (diff <= 0) return 'Closed';

  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(minutes, 1)}m`;
}

export function formatFormatLabel(format: TournamentFormat): string {
  switch (format) {
    case 'single_elimination':
      return 'Single Elimination';
    case 'double_elimination':
      return 'Double Elimination';
    case 'round_robin':
      return 'Round Robin';
    case 'swiss':
      return 'Swiss';
    case 'points':
      return 'Points / Battle Royale';
  }
}

export function formatTournamentStatusLabel(status: TournamentStatus): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'published':
      return 'Open';
    case 'closed':
      return 'Closed';
    case 'live':
      return 'Live';
    case 'completed':
      return 'Completed';
    case 'archived':
      return 'Archived';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function formatRegistrationStatusLabel(status: RegistrationStatus): string {
  switch (status) {
    case 'submitted':
      return 'Submitted';
    case 'pending':
      return 'Pending Approval';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function formatMatchStatusLabel(status: MatchStatus): string {
  switch (status) {
    case 'scheduled':
      return 'Scheduled';
    case 'live':
      return 'Live';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function formatNewsCategoryLabel(category: NewsCategory): string {
  switch (category) {
    case 'announcement':
      return 'Announcement';
    case 'tournament_update':
      return 'Tournament Update';
    case 'platform_news':
      return 'Platform News';
    case 'rules_advisory':
      return 'Rules Advisory';
  }
}

export function getFallbackGameCover(slug?: string | null): string {
  switch (slug) {
    case 'bgmi':
      return '/images/games/bgmi.jpg';
    case 'valorant':
      return '/images/games/valorant.jpg';
    case 'free-fire':
      return '/images/games/free-fire.jpg';
    case 'call-of-duty':
      return '/images/games/call-of-duty.jpg';
    case 'fortnite':
      return '/images/games/fortnite.jpg';
    case 'counter-strike-2':
      return '/images/games/counter-strike-2.jpg';
    case 'league-of-legends':
      return '/images/games/league-of-legends.svg';
    case 'rocket-league':
      return '/images/games/rocket-league.jpg';
    case 'apex-legends':
      return '/images/games/apex-legends.jpg';
    default:
      return '/images/games/default-game.svg';
  }
}

export function getSafeImageSrc(
  src: string | null | undefined,
  fallback = '/images/games/default-tournament.svg'
): string {
  if (!src) return fallback;
  return isSafeUrl(src) ? src : fallback;
}
