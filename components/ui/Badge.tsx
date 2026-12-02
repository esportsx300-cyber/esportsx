import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'default'
  | 'purple'
  | 'blue'
  | 'success'
  | 'warning'
  | 'danger';

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-white/5 text-[#A1A1AA] border-white/10',
  purple: 'bg-[#7C3AED]/15 text-[#C4B5FD] border-[#7C3AED]/35',
  blue: 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/35',
  success: 'bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/35',
  warning: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/35',
  danger: 'bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35',
};

export function Badge({
  children,
  variant = 'default',
  icon,
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] leading-none font-semibold uppercase tracking-[0.08em] tabular-nums whitespace-nowrap',
        variantStyles[variant],
        className
      )}
    >
      {icon && <span className="shrink-0" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
