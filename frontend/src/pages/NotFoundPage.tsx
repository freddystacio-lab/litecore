import { ArrowLeft, LayoutDashboard, LogIn, SearchX } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function NotFoundPage() {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Pagina no encontrada | VetLite';
  }, []);

  return (
    <main className="application-status-page">
      <section className="application-status-card">
        <span className="application-status-card__icon">
          <SearchX size={28} aria-hidden="true" />
        </span>
        <p>Error 404</p>
        <h1>Esta pagina no existe</h1>
        <p>
          Revisa el enlace o vuelve a una seccion disponible de la aplicacion.
        </p>
        <div className="application-status-card__actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Volver
          </button>
          <button
            className="button button--primary"
            type="button"
            onClick={() => navigate(auth.isAuthenticated ? '/' : '/login')}
          >
            {auth.isAuthenticated ? (
              <LayoutDashboard size={17} aria-hidden="true" />
            ) : (
              <LogIn size={17} aria-hidden="true" />
            )}
            {auth.isAuthenticated ? 'Ir al panel' : 'Iniciar sesion'}
          </button>
        </div>
      </section>
    </main>
  );
}
