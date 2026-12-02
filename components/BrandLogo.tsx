import { useId } from 'react';
import { cn } from '@/lib/utils';

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const gradId = useId();

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <path
          d="M20 2.5L35 9.5V21.2C35 29.4 28.6 35.7 20 38C11.4 35.7 5 29.4 5 21.2V9.5L20 2.5Z"
          fill="#14141B"
          stroke={`url(#${gradId})`}
          strokeWidth="2.2"
        />
        <path
          d="M13 13L19.6 20L13 27H17.2L21.7 22.1L26.2 27H30.4L23.8 20L30.4 13H26.2L21.7 17.9L17.2 13H13Z"
          fill="#F8FAFC"
        />
        <path d="M21.7 17.9L26.2 13H30.4L23.8 20L21.7 17.9Z" fill="#7C3AED" />
        <circle cx="20" cy="8" r="1.75" fill="#3B82F6" />
      </svg>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-[0.06em] text-[#F8FAFC]">
          E-SPORT <span className="text-[#7C3AED]">X</span>
        </span>
      )}
    </span>
  );
}
