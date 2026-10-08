import { zodResolver } from '@hookform/resolvers/zod';
import { HeartPulse, Loader2, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { isApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Ingresa un email valido.'),
  password: z.string().min(1, 'Ingresa la password.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

type LoginLocationState = {
  from?: string;
};

export function LoginPage() {
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Acceso | VetLite';
  }, []);

  const locationState = location.state as LoginLocationState | null;
  const redirectTo =
    locationState?.from && locationState.from !== '/login'
      ? locationState.from
      : '/';

  const form = useForm<LoginFormValues>({
    defaultValues: {
      email: 'admin@vetlite.local',
      password: '',
    },
    resolver: zodResolver(loginSchema),
  });

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(values: LoginFormValues) {
    setSubmitError(null);

    try {
      await auth.signIn(values);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setSubmitError(getLoginErrorMessage(error));
    }
  }

  const isSubmitting = form.formState.isSubmitting;

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-card__brand">
          <span className="brand-mark brand-mark--large">
            <HeartPulse size={28} aria-hidden="true" />
          </span>
          <div>
            <span>VetLite</span>
            <h1 id="login-title">Acceso operativo</h1>
          </div>
        </div>

        <p className="login-card__intro">
          Panel privado para administrar la demo local de la veterinaria.
        </p>

        <form className="login-form" onSubmit={form.handleSubmit(onSubmit)}>
          {auth.sessionNotice ? (
            <div className="permission-note" role="status">
              {auth.sessionNotice}
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              autoComplete="email"
              type="email"
              {...form.register('email')}
            />
            {form.formState.errors.email ? (
              <p className="field-error">{form.formState.errors.email.message}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              autoComplete="current-password"
              type="password"
              {...form.register('password')}
            />
            {form.formState.errors.password ? (
              <p className="field-error">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <div className="form-alert" role="alert">
              {submitError}
            </div>
          ) : null}

          <button
            className="button button--primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="spin" size={18} aria-hidden="true" />
            ) : (
              <LogIn size={18} aria-hidden="true" />
            )}
            Entrar al panel
          </button>
        </form>

        <p className="login-card__footnote">
          Backend real, sesion JWT y datos demo locales.
        </p>
      </section>
    </main>
  );
}

function getLoginErrorMessage(error: unknown) {
  if (isApiError(error)) {
    if (error.code === 'API_UNAVAILABLE') {
      return 'No pudimos conectar con el servicio. Revisa que la API este disponible e intenta nuevamente.';
    }

    if (error.status === 401) {
      return 'Email o password incorrectos.';
    }

    if (error.status === 429) {
      return 'Demasiados intentos. Espera un momento y vuelve a probar.';
    }

    return `${error.code}: ${error.message}`;
  }

  return 'No se pudo conectar con la API.';
}
