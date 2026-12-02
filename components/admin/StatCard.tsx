import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'purple',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  accent?: 'purple' | 'blue' | 'success' | 'warning';
}) {
  const accentClasses = {
    purple: 'bg-[#7C3AED]/15 text-[#C4B5FD] border-[#7C3AED]/30',
    blue: 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/30',
    success: 'bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/30',
    warning: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/30',
  };

  return (
    <Card padding="md" className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#A1A1AA]">
          {label}
        </p>
        <p className="mt-2 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
          {value}
        </p>
        {subtext && <p className="mt-1 text-xs text-[#A1A1AA]">{subtext}</p>}
      </div>
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
          accentClasses[accent]
        )}
      >
        {icon}
      </div>
    </Card>
  );
}
