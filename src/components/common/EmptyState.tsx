import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] px-6 py-10 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 rounded-full bg-[var(--surface-hover)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--text-secondary)] mb-4">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="px-4 py-2 rounded-md text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--aureo-accent)' }}
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2 rounded-md text-sm font-medium border border-[var(--surface-border)] bg-[var(--surface-hover)] text-[var(--text-primary)] hover:bg-[var(--surface-active)] transition-colors cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
