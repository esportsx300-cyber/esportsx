'use client';

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BaseFieldProps {
  label: string;
  hint?: string;
  error?: string;
  requiredMark?: boolean;
  wrapperClassName?: string;
}

const controlBaseClasses =
  'w-full min-h-[44px] rounded-lg bg-[#14141B] px-3.5 py-2.5 text-base text-[#F8FAFC] placeholder:text-[#71717A] border border-white/12 transition-colors duration-150 hover:border-white/20 focus:border-[#7C3AED] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#9333EA] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed user-invalid:border-[#EF4444]';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & BaseFieldProps;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, requiredMark, wrapperClassName, className, id, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
      <label
        htmlFor={fieldId}
        className="text-sm font-medium text-[#F8FAFC] flex items-center gap-1"
      >
        <span>{label}</span>
        {(requiredMark || props.required) && (
          <span className="text-[#9333EA]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="text-xs text-[#A1A1AA]">
          {hint}
        </span>
      )}
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          controlBaseClasses,
          error && 'border-[#EF4444] focus:border-[#EF4444]',
          className
        )}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-xs text-[#EF4444]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & BaseFieldProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, requiredMark, wrapperClassName, className, id, rows = 4, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
      <label
        htmlFor={fieldId}
        className="text-sm font-medium text-[#F8FAFC] flex items-center gap-1"
      >
        <span>{label}</span>
        {(requiredMark || props.required) && (
          <span className="text-[#9333EA]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="text-xs text-[#A1A1AA]">
          {hint}
        </span>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          controlBaseClasses,
          'resize-y min-h-[104px]',
          error && 'border-[#EF4444] focus:border-[#EF4444]',
          className
        )}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-xs text-[#EF4444]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & BaseFieldProps;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, requiredMark, wrapperClassName, className, id, children, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
      <label
        htmlFor={fieldId}
        className="text-sm font-medium text-[#F8FAFC] flex items-center gap-1"
      >
        <span>{label}</span>
        {(requiredMark || props.required) && (
          <span className="text-[#9333EA]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <span id={hintId} className="text-xs text-[#A1A1AA]">
          {hint}
        </span>
      )}
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          controlBaseClasses,
          error && 'border-[#EF4444] focus:border-[#EF4444]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-xs text-[#EF4444]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
});
