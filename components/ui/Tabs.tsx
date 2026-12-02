'use client';

import { useId, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TabDefinition {
  id: string;
  label: string;
  badge?: string | number;
  content: ReactNode;
}

export function Tabs({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Section tabs',
  className,
}: {
  tabs: TabDefinition[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const layoutId = useId();

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.08] pb-px"
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${layoutId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${layoutId}-panel-${tab.id}`}
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                isSelected ? 'text-[#F8FAFC]' : 'text-[#A1A1AA] hover:text-[#F8FAFC]'
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] tabular-nums text-[#F8FAFC]">
                  {tab.badge}
                </span>
              )}
              {isSelected && (
                <motion.span
                  layoutId={`tab-indicator-${layoutId}`}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#7C3AED]"
                />
              )}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => {
        const isSelected = tab.id === activeTab;
        return (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${layoutId}-panel-${tab.id}`}
            aria-labelledby={`${layoutId}-tab-${tab.id}`}
            hidden={!isSelected}
            className="pt-6"
          >
            {isSelected ? tab.content : null}
          </div>
        );
      })}
    </div>
  );
}
