import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AdminRoute({
  children,
  description = [
    'La administracion de usuarios y la matriz de permisos son solo para',
    'administradores. El backend conserva el bloqueo final de seguridad.',
  ].join(' '),
  title = 'Equipo requiere rol ADMIN',
}: {
  children: ReactNode;
  description?: string;
  title?: string;
}) {
  const auth = useAuth();

  if (auth.session?.user.role === 'ADMIN') {
    return children;
  }

  return (
    <section className="application-status-card application-status-card--inline">
      <span className="application-status-card__icon">
        <ShieldAlert size={28} aria-hidden="true" />
      </span>
      <p>Acceso restringido</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="application-status-card__actions">
        <Link className="button button--secondary" to="/">
          Volver al panel
        </Link>
      </div>
    </section>
  );
}
