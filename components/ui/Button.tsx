'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Link, { type LinkProps } from 'next/link';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-[#7C3AED] text-[#F8FAFC] hover:bg-[#6D28D9] border border-transparent shadow-[0_2px_12px_rgba(124,58,237,0.25)]',
  secondary:
    'bg-[#1B1B24] text-[#F8FAFC] hover:bg-[#242432] border border-white/10 hover:border-white/20',
  outline:
    'bg-transparent text-[#F8FAFC] hover:bg-[#1B1B24] border border-white/15 hover:border-[#7C3AED]/60',
  ghost:
    'bg-transparent text-[#A1A1AA] hover:text-[#F8FAFC] hover:bg-white/5 border border-transparent',
  danger:
    'bg-[#EF4444] text-[#F8FAFC] hover:bg-[#DC2626] border border-transparent',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 py-2 text-sm rounded-lg gap-1.5',
  md: 'min-h-[44px] px-5 py-2.5 text-sm font-medium rounded-lg gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-base font-medium rounded-xl gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.15 }}
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...(props as Record<string, unknown>)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  'aria-label'?: string;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer select-none active:scale-[0.98]',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
