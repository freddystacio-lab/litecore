import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type StatusTone = 'error' | 'loading' | 'neutral' | 'success' | 'warning';

type StatusCardProps = {
  actions?: ReactNode;
  children: ReactNode;
  icon: LucideIcon;
  status: StatusTone;
  statusLabel: string;
  title: string;
};

export function StatusCard({
  actions,
  children,
  icon: Icon,
  status,
  statusLabel,
  title,
}: StatusCardProps) {
  return (
    <section className={`status-card status-card--${status}`}>
      <header className="status-card__header">
        <div className="status-card__title">
          <span className={`status-card__icon status-card__icon--${status}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          <div>
            <h2>{title}</h2>
            <span className={`status-badge status-badge--${status}`}>
              {statusLabel}
            </span>
          </div>
        </div>
        {actions ? <div className="status-card__actions">{actions}</div> : null}
      </header>
      <div className="status-card__body">{children}</div>
    </section>
  );
}
