import { Loader2, Settings, ToggleLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BusinessSettings } from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { useBusinessLabels } from '../hooks/useBusinessLabels';
import { ErrorState } from '../pages/resource-utils';

type ModuleKey = keyof BusinessSettings['modules'];

export function ModuleRoute({
  children,
  module,
  title,
}: {
  children: React.ReactNode;
  module: ModuleKey;
  title: string;
}) {
  const auth = useAuth();
  const { settingsQuery } = useBusinessLabels();

  if (settingsQuery.isLoading) {
    return (
      <div className="resource-state">
        <Loader2 className="spin" size={20} aria-hidden="true" />
        <span>Comprobando configuracion</span>
      </div>
    );
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <ErrorState
        error={settingsQuery.error}
        fallback="No se pudo comprobar la configuracion del modulo."
        onRetry={() => void settingsQuery.refetch()}
      />
    );
  }

  if (settingsQuery.data.modules[module]) {
    return children;
  }

  return (
    <section className="application-status-card application-status-card--inline">
      <span className="application-status-card__icon">
        <ToggleLeft size={28} aria-hidden="true" />
      </span>
      <p>Modulo desactivado</p>
      <h1>{title} no esta disponible</h1>
      <p>
        Este modulo fue desactivado en la configuracion del negocio. Los datos
        existentes no se eliminan.
      </p>
      <div className="application-status-card__actions">
        <Link className="button button--secondary" to="/">
          Volver al panel
        </Link>
        {auth.session?.user.role === 'ADMIN' ? (
          <Link className="button button--primary" to="/settings">
            <Settings size={17} aria-hidden="true" />
            Revisar configuracion
          </Link>
        ) : null}
      </div>
    </section>
  );
}
