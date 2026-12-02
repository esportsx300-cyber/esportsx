import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  ctaLabel,
  ctaHref,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-[#14141B]/70 px-6 py-14 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[#C4B5FD]">
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A1A1AA]">{description}</p>
      {ctaLabel && ctaHref && (
        <div className="mt-6">
          <ButtonLink href={ctaHref} variant="primary" size="md">
            {ctaLabel}
          </ButtonLink>
        </div>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
