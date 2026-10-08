import { AlertTriangle, LayoutDashboard, RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

type ApplicationErrorBoundaryState = {
  hasError: boolean;
};

export class ApplicationErrorBoundary extends Component<
  { children: ReactNode },
  ApplicationErrorBoundaryState
> {
  state: ApplicationErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ApplicationErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected frontend error.', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="application-status-page">
        <section className="application-status-card" role="alert">
          <span className="application-status-card__icon">
            <AlertTriangle size={28} aria-hidden="true" />
          </span>
          <p>Error inesperado</p>
          <h1>No pudimos mostrar esta pantalla</h1>
          <p>
            Tus datos guardados no se modificaron. Recarga la aplicacion para
            volver a intentarlo.
          </p>
          <div className="application-status-card__actions">
            <button
              className="button button--primary"
              type="button"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={17} aria-hidden="true" />
              Recargar
            </button>
            <a className="button button--secondary" href="/">
              <LayoutDashboard size={17} aria-hidden="true" />
              Ir al inicio
            </a>
          </div>
        </section>
      </main>
    );
  }
}
