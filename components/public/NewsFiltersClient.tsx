'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { id: 'all', label: 'All Updates' },
  { id: 'announcement', label: 'Announcements' },
  { id: 'tournament_update', label: 'Tournament Updates' },
  { id: 'platform_news', label: 'Platform News' },
  { id: 'rules_advisory', label: 'Rules Advisories' },
];

export function NewsFiltersClient({
  activeCategory,
  initialQuery,
}: {
  activeCategory: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQuery);

  const pushFilter = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'all') params.delete(k);
      else params.set(k, v);
    });
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="News categories"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {CATEGORIES.map((cat) => {
          const selected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => pushFilter({ category: cat.id })}
              className={cn(
                'min-h-[42px] shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                selected
                  ? 'border-[#7C3AED] bg-[#7C3AED]/15 text-[#F8FAFC]'
                  : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:text-[#F8FAFC]'
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          pushFilter({ q: q.trim() || null });
        }}
        className="flex flex-col gap-3 sm:flex-row sm:items-end max-w-xl"
      >
        <Input
          label="Search Articles"
          type="search"
          placeholder="Search headlines or keywords..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          wrapperClassName="flex-1"
        />
        <Button type="submit" variant="primary">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </Button>
      </form>
    </div>
  );
}
