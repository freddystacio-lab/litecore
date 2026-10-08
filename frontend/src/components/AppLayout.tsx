import {
  HeartPulse,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { buildNavigation } from '../config/navigation-registry';
import { useBusinessLabels } from '../hooks/useBusinessLabels';
import { NotificationCenter } from './NotificationCenter';
import { ServiceAvailabilityBanner } from './ServiceAvailabilityBanner';
import { useUnsavedChangesContext } from './UnsavedChangesProvider';

export function AppLayout({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { coreLabels, settingsQuery } = useBusinessLabels();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { confirmDiscard } = useUnsavedChangesContext();
  const businessSettings = settingsQuery.data;
  const navigationSections = useMemo(
    () =>
      buildNavigation({
        labels: coreLabels,
        modules: businessSettings?.modules,
        role: auth.session?.user.role,
      }),
    [
      auth.session?.user.role,
      businessSettings,
      coreLabels,
    ],
  );
  const navigationItems = navigationSections.flatMap(
    (section) => section.items,
  );
  const currentItem =
    navigationItems.find((item) => item.to === location.pathname) ??
    navigationItems[0];
  const shellStyle = buildBrandStyle(
    businessSettings?.branding.primaryColor,
    businessSettings?.branding.secondaryColor,
  );

  useEffect(() => {
    if (!isSidebarOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    document.title = `${currentItem.label} | ${
      businessSettings?.businessName ?? 'VetLite'
    }`;
  }, [businessSettings?.businessName, currentItem.label]);

  async function handleLogout() {
    if (!confirmDiscard()) {
      return;
    }

    setIsLoggingOut(true);
    await auth.signOut();
    setIsLoggingOut(false);
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell" style={shellStyle}>
      <a className="skip-link" href="#main-content">
        Ir al contenido principal
      </a>
      <aside className={`sidebar ${isSidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <span className="brand-mark">
            <HeartPulse size={22} aria-hidden="true" />
          </span>
          <div>
            <strong>{businessSettings?.businessName ?? 'VetLite'}</strong>
            <span>Gestion operativa</span>
          </div>
          <button
            className="icon-button sidebar__close"
            type="button"
            aria-label="Cerrar navegacion"
            title="Cerrar navegacion"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar__navigation">
          {navigationSections.map((section) => (
            <section className="sidebar__navigation-section" key={section.id}>
              <div className="sidebar__section-label">{section.label}</div>
              <nav className="sidebar__nav" aria-label={section.label}>
                {section.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      className={({ isActive }) =>
                        `nav-item ${isActive ? 'nav-item--active' : ''}`
                      }
                      end={item.to === '/'}
                      key={item.id}
                      to={item.to}
                      onClick={(event) => {
                        if (!confirmDiscard()) {
                          event.preventDefault();
                          return;
                        }

                        setIsSidebarOpen(false);
                      }}
                    >
                      <Icon size={18} aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </section>
          ))}
        </div>

        <div className="sidebar__account">
          <div className="account-chip">
            <span>{auth.session?.user.name.slice(0, 1).toUpperCase()}</span>
          </div>
          <div className="account-copy">
            <strong>{auth.session?.user.name}</strong>
            <span>{auth.session?.user.email}</span>
          </div>
          <span className="role-badge">{auth.session?.user.role}</span>
        </div>
      </aside>

      <button
        className={`sidebar-backdrop ${
          isSidebarOpen ? 'sidebar-backdrop--open' : ''
        }`}
        type="button"
        aria-label="Cerrar navegacion"
        aria-hidden={!isSidebarOpen}
        tabIndex={isSidebarOpen ? 0 : -1}
        onClick={() => setIsSidebarOpen(false)}
      />

      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-button topbar__menu"
            type="button"
            aria-label="Abrir navegacion"
            aria-expanded={isSidebarOpen}
            title="Abrir navegacion"
            onClick={() => setIsSidebarOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <div className="topbar__title">
            <span>Panel operativo</span>
            <strong key={currentItem.to}>{currentItem.label}</strong>
          </div>

          <span className="role-badge topbar__role">
            {auth.session?.user.role}
          </span>
          <NotificationCenter />
          <button
            className="button button--secondary"
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={17} aria-hidden="true" />
            <span className="topbar__logout-label">
              {isLoggingOut ? 'Cerrando' : 'Salir'}
            </span>
          </button>
        </header>

        <ServiceAvailabilityBanner />

        <main className="content" id="main-content" key={location.pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}

function buildBrandStyle(
  primaryColor?: string | null,
  secondaryColor?: string | null,
): CSSProperties | undefined {
  const style: Record<string, string> = {};

  if (isHexColor(primaryColor)) {
    style['--primary'] = primaryColor;
    style['--primary-strong'] = primaryColor;
    style['--primary-soft'] = hexToRgba(primaryColor, 0.12);
    style['--ring'] = hexToRgba(primaryColor, 0.2);
  }

  if (isHexColor(secondaryColor)) {
    style['--blue'] = secondaryColor;
    style['--blue-soft'] = hexToRgba(secondaryColor, 0.12);
  }

  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

function isHexColor(value?: string | null): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function hexToRgba(hexColor: string, alpha: number) {
  const red = Number.parseInt(hexColor.slice(1, 3), 16);
  const green = Number.parseInt(hexColor.slice(3, 5), 16);
  const blue = Number.parseInt(hexColor.slice(5, 7), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
