import type { SVGProps } from 'react';
import { Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GameSymbolProps {
  slug?: string | null;
  className?: string;
}

const SLUG_COLORS: Record<string, string> = {
  bgmi: 'text-[#F59E0B]',
  valorant: 'text-[#FB7185]',
  'free-fire': 'text-[#FB923C]',
  'call-of-duty': 'text-[#38BDF8]',
  fortnite: 'text-[#C084FC]',
  'counter-strike-2': 'text-[#FACC15]',
  'league-of-legends': 'text-[#60A5FA]',
  'rocket-league': 'text-[#3B82F6]',
  'apex-legends': 'text-[#F87171]',
};

function SvgBase({
  children,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('h-4 w-4 shrink-0', className)}
      {...props}
    >
      {children}
    </svg>
  );
}

export function GameSymbol({ slug, className }: GameSymbolProps) {
  const color = (slug && SLUG_COLORS[slug]) || 'text-[#C4B5FD]';
  const cls = cn(color, className);

  switch (slug) {
    case 'bgmi':
      // Level-3 ballistic combat helmet & visor silhouette
      return (
        <SvgBase className={cls}>
          <path
            d="M5 12a7 7 0 0 1 14 0v5.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V12Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect x="7.5" y="10" width="9" height="3.2" rx="1" fill="currentColor" />
          <path d="M12 4.5V7M9 16.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </SvgBase>
      );

    case 'valorant':
      // Sharp radiant dual-wing V emblem
      return (
        <SvgBase className={cls}>
          <path
            d="M3.5 6.5 10.5 18.5h-4L3.5 12V6.5ZM20.5 6.5 13.5 18.5h4l3-6.5V6.5Z"
            fill="currentColor"
          />
          <path d="M12 5.5 9.5 10h5L12 5.5Z" fill="#C4B5FD" />
        </SvgBase>
      );

    case 'free-fire':
      // Dual combat survival flame crest
      return (
        <SvgBase className={cls}>
          <path
            d="M12.8 3.2c1.2 2.4.5 4.3-1 5.8 1.9-.3 3.7-1.4 4.4-3.3 2 1.8 3.1 4.4 2.8 7.3-.4 3.9-3.6 6.8-7 6.8s-6.5-2.7-6.8-6.4c-.3-3.1 1.4-6 4.4-8.4.4 1.6 1.5 2.5 3.2-1.8Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 13.5v4.5M10 15.5l2-2 2 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </SvgBase>
      );

    case 'call-of-duty':
      // Tactical quad-chevron & optic sight emblem
      return (
        <SvgBase className={cls}>
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="m9 10.5 3-2.5 3 2.5M9 14.5 12 12l3 2.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </SvgBase>
      );

    case 'fortnite':
      // Storm-rift shield & lightning crest
      return (
        <SvgBase className={cls}>
          <path
            d="M12 3 19 6.2v5.4c0 4.5-3 7.8-7 9.4-4-1.6-7-4.9-7-9.4V6.2L12 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M13 7.5 9.5 12.5h3l-1.5 4.5 4-5.5h-3l1-4Z"
            fill="currentColor"
          />
        </SvgBase>
      );

    case 'counter-strike-2':
      // Precision crosshair & tactical bomb-site wing
      return (
        <SvgBase className={cls}>
          <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <path
            d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </SvgBase>
      );

    case 'league-of-legends':
      // Competitive MOBA nexus crystal & crown
      return (
        <SvgBase className={cls}>
          <path
            d="M12 3.5 17.5 9 12 20.5 6.5 9 12 3.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M12 7.5 14.5 11 12 16.5 9.5 11 12 7.5Z"
            fill="currentColor"
          />
          <path d="M5 6.5h2.5M16.5 6.5H19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </SvgBase>
      );

    case 'rocket-league':
      // Supersonic stadium boost shield & wing
      return (
        <SvgBase className={cls}>
          <path
            d="M4.5 7.5 12 4l7.5 3.5V13c0 3.7-3 6.5-7.5 7.8C7.5 19.5 4.5 16.7 4.5 13V7.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12.5" r="3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7.5 9.5h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </SvgBase>
      );

    case 'apex-legends':
      // Apex A-talon delta crest
      return (
        <SvgBase className={cls}>
          <path
            d="M12 3.5 4 19.5h4.2l3.8-8 3.8 8H20L12 3.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M9.5 16h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </SvgBase>
      );

    default:
      return <Gamepad2 className={cls} aria-hidden="true" />;
  }
}
