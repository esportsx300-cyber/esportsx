'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Gamepad2 } from 'lucide-react';
import { GameSymbol } from '@/components/ui/GameSymbol';
import { SafeImage } from '@/components/ui/SafeImage';
import { cn, getFallbackGameCover } from '@/lib/utils';
import type { Game } from '@/types/database';

export interface GameOptionPickerProps {
  label: string;
  games: Game[];
  value: string;
  onChange: (value: string) => void;
  valueMode?: 'slug' | 'id';
  allOption?: { value: string; label: string; subtitle?: string };
  requiredMark?: boolean;
  error?: string;
  className?: string;
}

export function GameOptionPicker({
  label,
  games,
  value,
  onChange,
  valueMode = 'slug',
  allOption,
  requiredMark,
  error,
  className,
}: GameOptionPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const listboxId = useId();

  const getValue = (g: Game) => (valueMode === 'id' ? g.id : g.slug);
  const selectedGame = games.find((g) => getValue(g) === value) ?? null;

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const optionsList: Array<{
    value: string;
    slug?: string;
    label: string;
    subtitle: string;
    imageSrc: string | null;
    fallbackSrc: string;
  }> = [
    ...(allOption
      ? [
          {
            value: allOption.value,
            label: allOption.label,
            subtitle: allOption.subtitle ?? 'All supported competitive arenas',
            imageSrc: null,
            fallbackSrc: '/images/games/default-game.svg',
          },
        ]
      : []),
    ...games.map((g) => {
      const fb = getFallbackGameCover(g.slug);
      return {
        value: getValue(g),
        slug: g.slug,
        label: g.name,
        subtitle: `${g.genre} • ${g.short_code}`,
        imageSrc: g.cover_url || g.icon_url || fb,
        fallbackSrc: fb,
      };
    }),
  ];

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const idx = optionsList.findIndex((o) => o.value === value);
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % optionsList.length
          : (idx - 1 + optionsList.length) % optionsList.length;
      const target = optionsList[nextIdx];
      if (target) onChange(target.value);
    }
  };

  return (
    <div ref={rootRef} className={cn('relative flex flex-col gap-1.5', className)}>
      <span
        id={labelId}
        className="text-sm font-medium text-[#F8FAFC] flex items-center gap-1"
      >
        <span>{label}</span>
        {requiredMark && (
          <span className="text-[#9333EA]" aria-hidden="true">
            *
          </span>
        )}
      </span>

      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-controls={listboxId}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-lg border bg-[#14141B] px-3 py-2 text-left text-sm text-[#F8FAFC] transition-colors duration-150',
          open
            ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/25'
            : error
              ? 'border-[#EF4444]'
              : 'border-white/12 hover:border-white/25'
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selectedGame ? (
            <span className="relative h-6 w-10 shrink-0 overflow-hidden rounded border border-white/15 bg-[#09090D]">
              <SafeImage
                src={selectedGame.cover_url || selectedGame.icon_url || getFallbackGameCover(selectedGame.slug)}
                fallbackSrc={getFallbackGameCover(selectedGame.slug)}
                alt={selectedGame.name}
                fill
                sizes="40px"
                className="object-cover"
              />
            </span>
          ) : (
            <span className="flex h-6 w-10 shrink-0 items-center justify-center rounded border border-white/10 bg-[#1B1B24] text-[#C4B5FD]">
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <span className="flex min-w-0 items-center gap-2 truncate font-medium">
            {selectedGame && <GameSymbol slug={selectedGame.slug} className="h-4 w-4" />}
            <span className="truncate">
              {selectedGame ? selectedGame.name : allOption?.label ?? 'Select a game'}
            </span>
          </span>
        </span>

        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform duration-200',
            open && 'rotate-180 text-[#C4B5FD]'
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute top-full left-0 right-0 z-50 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-white/15 bg-[#14141B] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          {optionsList.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className={cn(
                    'flex min-h-[46px] w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                    isSelected
                      ? 'bg-[#7C3AED]/20 text-[#F8FAFC]'
                      : 'text-[#A1A1AA] hover:bg-white/[0.05] hover:text-[#F8FAFC]'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {opt.imageSrc ? (
                      <span className="relative h-7 w-12 shrink-0 overflow-hidden rounded border border-white/15 bg-[#09090D]">
                        <SafeImage
                          src={opt.imageSrc}
                          fallbackSrc={opt.fallbackSrc}
                          alt={opt.label}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </span>
                    ) : (
                      <span className="flex h-7 w-12 shrink-0 items-center justify-center rounded border border-white/10 bg-[#1B1B24] text-[#C4B5FD]">
                        <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[#F8FAFC]">
                        {opt.slug && <GameSymbol slug={opt.slug} className="h-3.5 w-3.5" />}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      <span className="block truncate text-[11px] text-[#A1A1AA]">
                        {opt.subtitle}
                      </span>
                    </span>
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-[#EF4444]">
          {error}
        </p>
      )}
    </div>
  );
}

export function GameQuickFilterStrip({
  games,
  activeGameSlug,
  onSelect,
}: {
  games: Game[];
  activeGameSlug: string;
  onSelect: (slug: string) => void;
}) {
  if (games.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Filter by game title"
      className="esx-snap-row no-scrollbar flex items-center gap-2.5 pb-1"
    >
      <button
        type="button"
        aria-pressed={activeGameSlug === 'all' || !activeGameSlug}
        onClick={() => onSelect('all')}
        className={cn(
          'inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all duration-150',
          activeGameSlug === 'all' || !activeGameSlug
            ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-[#F8FAFC] shadow-[0_0_20px_rgba(124,58,237,0.22)]'
            : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:border-white/25 hover:text-[#F8FAFC]'
        )}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1B1B24] text-[#C4B5FD]">
          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span>All Games</span>
      </button>

      {games.map((g) => {
        const selected = activeGameSlug === g.slug;
        const cover = g.cover_url || g.icon_url || getFallbackGameCover(g.slug);
        return (
          <button
            key={g.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(g.slug)}
            className={cn(
              'inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl border pr-3.5 pl-1.5 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-150',
              selected
                ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-[#F8FAFC] shadow-[0_0_20px_rgba(124,58,237,0.24)]'
                : 'border-white/10 bg-[#14141B] text-[#A1A1AA] hover:border-white/25 hover:text-[#F8FAFC]'
            )}
          >
            <span className="relative h-7 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-[#09090D]">
              <SafeImage
                src={cover}
                fallbackSrc={getFallbackGameCover(g.slug)}
                alt={g.name}
                fill
                sizes="44px"
                className="object-cover"
              />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GameSymbol slug={g.slug} className="h-3.5 w-3.5" />
              <span>{g.name}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
