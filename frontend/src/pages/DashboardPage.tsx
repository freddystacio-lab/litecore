import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  Database,
  Loader2,
  PackageSearch,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  WalletCards,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '../api/client';
import {
  getBusinessSettings,
  getDashboard,
  getHealth,
  type AppointmentStatus,
  type DashboardInventoryProduct,
  type NotificationCategory,
  type NotificationSeverity,
  type PaymentMethod,
  type ProductUnitOfMeasure,
  type WorkSessionStatus,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { StatusCard } from '../components/StatusCard';

type CardStatus = 'error' | 'loading' | 'neutral' | 'success' | 'warning';

const cashStatusLabels = {
  CLOSED: 'Cerrada',
  NONE: 'Sin caja',
  OPEN: 'Abierta',
} as const;

const paymentMethodLabels: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  CASH: 'Efectivo',
  OTHER: 'Otro',
};

const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  CANCELLED: 'Canceladas',
  COMPLETED: 'Completadas',
  CONFIRMED: 'Confirmadas',
  NO_SHOW: 'No asistieron',
  SCHEDULED: 'Agendadas',
};

const workSessionStatusLabels: Record<WorkSessionStatus, string> = {
  CANCELLED: 'Canceladas',
  COMPLETED: 'Cerradas',
  IN_PROGRESS: 'En curso',
};

const severityLabels: Record<NotificationSeverity, string> = {
  ACTION_REQUIRED: 'Requiere accion',
  CRITICAL: 'Criticas',
  INFO: 'Informativas',
  WARNING: 'Advertencias',
};

const categoryLabels: Record<NotificationCategory, string> = {
  AGENDA: 'Agenda',
  CASH_REGISTER: 'Caja',
  DOCUMENTS: 'Documentos',
  INVENTORY: 'Inventario',
  REMINDERS: 'Recordatorios',
  SALES_PAYMENTS: 'Ventas y pagos',
  SECURITY: 'Seguridad',
  SYSTEM: 'Sistema',
};

const unitLabels: Record<ProductUnitOfMeasure, string> = {
  BOX: 'caja',
  DOSE: 'dosis',
  G: 'g',
  KG: 'kg',
  L: 'l',
  ML: 'ml',
  OTHER: 'u.',
  PACKAGE: 'paquete',
  UNIT: 'u.',
};

export function DashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const token = auth.session?.accessToken;
  const [selectedDate, setSelectedDate] = useState('');

  const healthQuery = useQuery({
    queryFn: getHealth,
    queryKey: ['health'],
    refetchInterval: 30_000,
  });

  const settingsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getBusinessSettings(token!),
    queryKey: ['business-settings', token],
  });

  const dashboardQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getDashboard(token!, selectedDate || undefined),
    queryKey: ['reports-dashboard', token, selectedDate || null],
    refetchInterval: 60_000,
  });

  useEffect(() => {
    const sessionExpired =
      (isApiError(settingsQuery.error) && settingsQuery.error.status === 401) ||
      (isApiError(dashboardQuery.error) && dashboardQuery.error.status === 401);

    if (sessionExpired) {
      auth.clearSession();
      navigate('/login', { replace: true });
    }
  }, [auth, dashboardQuery.error, navigate, settingsQuery.error]);

  const dashboard = dashboardQuery.data;
  const settings = settingsQuery.data;
  const currencyCode = settings?.localization.currencyCode ?? 'CLP';
  const health = healthQuery.data;
  const criticalProducts = useMemo(
    () =>
      dashboard
        ? uniqueProducts([
            ...dashboard.inventory.negativeStockProducts,
            ...dashboard.inventory.outOfStockProducts,
            ...dashboard.inventory.lowStockProducts,
          ]).slice(0, 6)
        : [],
    [dashboard],
  );

  const dashboardStatus: CardStatus = dashboardQuery.isLoading
    ? 'loading'
    : dashboardQuery.isError
      ? isApiError(dashboardQuery.error) && dashboardQuery.error.status === 403
        ? 'warning'
        : 'error'
      : 'success';

  const healthStatus: CardStatus = healthQuery.isLoading
    ? 'loading'
    : healthQuery.isError
      ? 'error'
      : 'success';

  const cashStatus: CardStatus = dashboardQuery.isLoading
    ? 'loading'
    : dashboardQuery.isError
      ? dashboardStatus
      : dashboard?.cash.status === 'OPEN'
        ? 'success'
        : dashboard?.cash.status === 'CLOSED'
          ? 'neutral'
          : 'warning';

  const inventoryStatus: CardStatus = dashboardQuery.isLoading
    ? 'loading'
    : dashboardQuery.isError
      ? dashboardStatus
      : dashboard &&
          (dashboard.inventory.lowStockCount > 0 ||
            dashboard.inventory.outOfStockCount > 0 ||
            dashboard.inventory.negativeStockCount > 0)
        ? 'warning'
        : 'success';

  const notificationsStatus: CardStatus = dashboardQuery.isLoading
    ? 'loading'
    : dashboardQuery.isError
      ? dashboardStatus
      : dashboard && dashboard.notifications.unreadCount > 0
        ? 'warning'
        : 'success';

  return (
    <div className="dashboard">
      <section className="page-heading">
        <div>
          <p>Resumen</p>
          <h1>Panel operativo</h1>
        </div>
        <div className="page-heading__actions">
          <label className="dashboard-date-filter">
            <span>Dia</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </label>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              void healthQuery.refetch();
              void settingsQuery.refetch();
              void dashboardQuery.refetch();
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </div>
      </section>

      <section className="status-grid" aria-label="Estado del dia">
        <StatusCard
          icon={CalendarDays}
          status={dashboardStatus}
          statusLabel={getStatusLabel(dashboardStatus)}
          title="Estado del dia"
        >
          {dashboardQuery.isLoading ? (
            <LoadingCopy text="Cargando resumen operativo" />
          ) : dashboardQuery.isError || !dashboard ? (
            <DashboardError
              error={dashboardQuery.error}
              fallback="No se pudo cargar el dashboard operativo."
              onRetry={() => void dashboardQuery.refetch()}
            />
          ) : (
            <>
              <dl className="definition-list">
                <div>
                  <dt>Fecha</dt>
                  <dd>{formatBusinessDate(dashboard.businessDate)}</dd>
                </div>
                <div>
                  <dt>Rango</dt>
                  <dd>
                    {formatDateTime(dashboard.range.from)} -{' '}
                    {formatDateTime(dashboard.range.to)}
                  </dd>
                </div>
                <div>
                  <dt>Zona</dt>
                  <dd>{dashboard.range.timeZone}</dd>
                </div>
                <div>
                  <dt>Generado</dt>
                  <dd>{formatDateTime(dashboard.generatedAt)}</dd>
                </div>
              </dl>
              <p className="dashboard-note">
                Los totales usan venta confirmada y pagos activos separados.
              </p>
            </>
          )}
        </StatusCard>

        <StatusCard
          icon={Banknote}
          status={cashStatus}
          statusLabel={dashboard?.cash.status ? cashStatusLabels[dashboard.cash.status] : getStatusLabel(cashStatus)}
          title="Caja"
        >
          {renderDashboardBody(dashboardQuery, () => (
            <>
              <dl className="definition-list">
                <div>
                  <dt>Estado</dt>
                  <dd>{cashStatusLabels[dashboard!.cash.status]}</dd>
                </div>
                <div>
                  <dt>Caja abierta</dt>
                  <dd>
                    {dashboard!.cash.openSession
                      ? formatDateTime(dashboard!.cash.openSession.openedAt)
                      : 'No hay caja abierta'}
                  </dd>
                </div>
                <div>
                  <dt>Efectivo esperado</dt>
                  <dd>{formatExpectedCash(dashboard!.cash.openSession, currencyCode)}</dd>
                </div>
                <div>
                  <dt>Ultima cerrada</dt>
                  <dd>
                    {dashboard!.cash.lastClosedSession?.closedAt
                      ? formatDateTime(dashboard!.cash.lastClosedSession.closedAt)
                      : 'Sin cierres registrados'}
                  </dd>
                </div>
                <div>
                  <dt>Diferencia</dt>
                  <dd>
                    {formatOptionalMoney(
                      dashboard!.cash.lastClosedSession?.differenceCents ?? null,
                      currencyCode,
                    )}
                  </dd>
                </div>
              </dl>
              <button
                className="button button--secondary"
                type="button"
                onClick={() => navigate('/cash-register')}
              >
                Revisar caja
              </button>
            </>
          ))}
        </StatusCard>

        <StatusCard
          icon={WalletCards}
          status={dashboardStatus}
          statusLabel={getStatusLabel(dashboardStatus)}
          title="Ventas y pagos"
        >
          {renderDashboardBody(dashboardQuery, () => (
            <>
              <dl className="definition-list">
                <div>
                  <dt>Ventas confirmadas</dt>
                  <dd>
                    {dashboard!.sales.confirmedCount} -{' '}
                    {formatMoney(dashboard!.sales.confirmedTotalCents, currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt>Ventas pendientes</dt>
                  <dd>
                    {dashboard!.sales.pendingCount} - saldo{' '}
                    {formatMoney(dashboard!.sales.pendingBalanceCents, currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt>Pagos activos</dt>
                  <dd>
                    {dashboard!.payments.activeCount} -{' '}
                    {formatMoney(dashboard!.payments.activeTotalCents, currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt>Pagos anulados</dt>
                  <dd>
                    {dashboard!.payments.voidedCount} -{' '}
                    {formatMoney(dashboard!.payments.voidedTotalCents, currencyCode)}
                  </dd>
                </div>
              </dl>
              <CompactList
                emptyLabel="Sin pagos activos por metodo"
                items={dashboard!.payments.byMethod
                  .filter((item) => item.activeCount > 0)
                  .map((item) => ({
                    label: paymentMethodLabels[item.method],
                    value: `${item.activeCount} - ${formatMoney(
                      item.activeAmountCents,
                      currencyCode,
                    )}`,
                  }))}
              />
              <button
                className="button button--secondary"
                type="button"
                onClick={() => navigate('/sales')}
              >
                Revisar ventas
              </button>
            </>
          ))}
        </StatusCard>
      </section>

      <section className="dashboard-operational-grid" aria-label="Resumen operacional">
        <StatusCard
          icon={PackageSearch}
          status={inventoryStatus}
          statusLabel={getStatusLabel(inventoryStatus)}
          title="Inventario"
        >
          {renderDashboardBody(dashboardQuery, () => (
            <>
              <dl className="definition-list">
                <div>
                  <dt>Bajo stock</dt>
                  <dd>{dashboard!.inventory.lowStockCount}</dd>
                </div>
                <div>
                  <dt>Sin stock</dt>
                  <dd>{dashboard!.inventory.outOfStockCount}</dd>
                </div>
                <div>
                  <dt>Stock negativo</dt>
                  <dd>{dashboard!.inventory.negativeStockCount}</dd>
                </div>
              </dl>
              <CompactList
                emptyLabel="No hay productos criticos"
                items={criticalProducts.map((product) => ({
                  label: product.name,
                  value: `${formatStock(product.currentStock)} / min ${formatStock(
                    product.minimumStock,
                  )} ${unitLabels[product.unitOfMeasure]}`,
                }))}
              />
              <CompactList
                emptyLabel="Sin ajustes recientes"
                items={dashboard!.inventory.recentAdjustments.map((adjustment) => ({
                  label: adjustment.productName,
                  value: `${formatSignedDecimal(adjustment.quantityDelta)} - ${formatDateTime(
                    adjustment.occurredAt,
                  )}`,
                }))}
              />
              <button
                className="button button--secondary"
                type="button"
                onClick={() => navigate('/products')}
              >
                Revisar inventario
              </button>
            </>
          ))}
        </StatusCard>

        <StatusCard
          icon={Stethoscope}
          status={dashboardStatus}
          statusLabel={getStatusLabel(dashboardStatus)}
          title="Operaciones"
        >
          {renderDashboardBody(dashboardQuery, () => (
            <>
              <dl className="definition-list">
                <div>
                  <dt>Atenciones en curso</dt>
                  <dd>{dashboard!.operations.inProgressWorkSessions}</dd>
                </div>
              </dl>
              <CompactList
                emptyLabel="Sin citas para el dia"
                items={dashboard!.operations.appointmentsByStatus.map((item) => ({
                  label: appointmentStatusLabels[item.status],
                  value: String(item.count),
                }))}
              />
              <CompactList
                emptyLabel="Sin atenciones cerradas hoy"
                items={dashboard!.operations.closedWorkSessionsByStatus.map((item) => ({
                  label: workSessionStatusLabels[item.status],
                  value: String(item.count),
                }))}
              />
              <div className="dashboard-card-actions">
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => navigate('/appointments')}
                >
                  Citas
                </button>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => navigate('/work-sessions')}
                >
                  Atenciones
                </button>
              </div>
            </>
          ))}
        </StatusCard>

        <StatusCard
          icon={Bell}
          status={notificationsStatus}
          statusLabel={getStatusLabel(notificationsStatus)}
          title="Notificaciones"
        >
          {renderDashboardBody(dashboardQuery, () => (
            <>
              <dl className="definition-list">
                <div>
                  <dt>No leidas</dt>
                  <dd>{dashboard!.notifications.unreadCount}</dd>
                </div>
              </dl>
              <CompactList
                emptyLabel="Sin accionables pendientes"
                items={dashboard!.notifications.unreadActionableBySeverity.map(
                  (item) => ({
                    label: severityLabels[item.severity],
                    value: String(item.count),
                  }),
                )}
              />
              <CompactList
                emptyLabel="Sin categorias pendientes"
                items={dashboard!.notifications.unreadByCategory.map((item) => ({
                  label: categoryLabels[item.category],
                  value: String(item.count),
                }))}
              />
            </>
          ))}
        </StatusCard>

        <StatusCard
          icon={Building2}
          status={settingsQuery.isLoading ? 'loading' : settingsQuery.isError ? 'warning' : 'success'}
          statusLabel={settings?.businessName ?? getStatusLabel(settingsQuery.isLoading ? 'loading' : settingsQuery.isError ? 'warning' : 'success')}
          title="Negocio y sesion"
        >
          {settingsQuery.isLoading ? (
            <LoadingCopy text="Cargando configuracion" />
          ) : settingsQuery.isError || !settings ? (
            <ErrorCopy
              error={settingsQuery.error}
              fallback="No se pudo leer la configuracion del negocio."
            />
          ) : (
            <>
              <div className="business-name">{settings.businessName}</div>
              <dl className="definition-list">
                <div>
                  <dt>Moneda</dt>
                  <dd>{settings.localization.currencyCode}</dd>
                </div>
                <div>
                  <dt>Zona horaria</dt>
                  <dd>{settings.localization.timeZone}</dd>
                </div>
                <div>
                  <dt>Usuario</dt>
                  <dd>{auth.session?.user.email}</dd>
                </div>
                <div>
                  <dt>Rol</dt>
                  <dd>{auth.session?.user.role}</dd>
                </div>
              </dl>
            </>
          )}
        </StatusCard>
      </section>

      <section className="snapshot-strip" aria-label="Estado tecnico">
        <SnapshotItem
          icon={healthQuery.isError ? WifiOff : Wifi}
          label="API"
          value={healthQuery.isSuccess ? 'Online' : 'Pendiente'}
        />
        <SnapshotItem
          icon={Database}
          label="Base de datos"
          value={health?.database.name ?? 'Sin confirmar'}
        />
        <SnapshotItem
          icon={ShieldCheck}
          label="Permisos"
          value={auth.session?.user.role ?? 'Sin sesion'}
        />
      </section>
    </div>
  );
}

function renderDashboardBody<T>(
  query: UseQueryResult<T, Error>,
  render: () => ReactNode,
) {
  if (query.isLoading) {
    return <LoadingCopy text="Cargando datos" />;
  }

  if (query.isError) {
    return (
      <ErrorCopy
        error={query.error}
        fallback="No se pudo cargar esta seccion."
      />
    );
  }

  return render();
}

function LoadingCopy({ text }: { text: string }) {
  return (
    <div className="inline-state">
      <Loader2 className="spin" size={18} aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

function DashboardError({
  error,
  fallback,
  onRetry,
}: {
  error: unknown;
  fallback: string;
  onRetry: () => void;
}) {
  return (
    <div className="dashboard-error">
      <ErrorCopy error={error} fallback={fallback} />
      <button className="button button--secondary" type="button" onClick={onRetry}>
        <RefreshCw size={17} aria-hidden="true" />
        Reintentar
      </button>
    </div>
  );
}

function ErrorCopy({
  error,
  fallback,
}: {
  error: unknown;
  fallback: string;
}) {
  if (isApiError(error)) {
    const title = error.status === 403 ? 'No disponible para tu rol.' : error.message;

    return (
      <div className="inline-state inline-state--error">
        <AlertTriangle size={18} aria-hidden="true" />
        <span>
          {title} <small>{error.code}</small>
        </span>
      </div>
    );
  }

  return (
    <div className="inline-state inline-state--error">
      <AlertTriangle size={18} aria-hidden="true" />
      <span>{fallback}</span>
    </div>
  );
}

function CompactList({
  emptyLabel,
  items,
}: {
  emptyLabel: string;
  items: Array<{ label: string; value: string }>;
}) {
  const visibleItems = items.filter((item) => item.value !== '0');

  if (visibleItems.length === 0) {
    return <p className="dashboard-empty">{emptyLabel}</p>;
  }

  return (
    <ul className="dashboard-compact-list">
      {visibleItems.map((item) => (
        <li key={`${item.label}-${item.value}`}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </li>
      ))}
    </ul>
  );
}

function SnapshotItem({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="snapshot-item">
      <Icon size={18} aria-hidden="true" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getStatusLabel(status: CardStatus) {
  if (status === 'success') {
    return 'OK';
  }

  if (status === 'loading') {
    return 'Cargando';
  }

  if (status === 'warning') {
    return 'Atencion';
  }

  if (status === 'neutral') {
    return 'Sin alerta';
  }

  return 'Error';
}

function uniqueProducts(products: DashboardInventoryProduct[]) {
  const seen = new Set<string>();

  return products.filter((product) => {
    if (seen.has(product.id)) {
      return false;
    }

    seen.add(product.id);
    return true;
  });
}

function formatOptionalMoney(value: number | null, currencyCode: string) {
  if (value === null) {
    return 'No disponible para tu rol';
  }

  return formatMoney(value, currencyCode);
}

function formatExpectedCash(
  openSession: { expectedCashCents: number | null } | null,
  currencyCode: string,
) {
  if (!openSession) {
    return 'No hay caja abierta';
  }

  return formatOptionalMoney(openSession.expectedCashCents, currencyCode);
}

function formatMoney(cents: number, currencyCode: string) {
  return new Intl.NumberFormat('es-CL', {
    currency: currencyCode,
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(cents / 100);
}

function formatBusinessDate(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'full',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatStock(value: string) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    return value;
  }

  return new Intl.NumberFormat('es-CL', {
    maximumFractionDigits: 3,
    minimumFractionDigits: 0,
  }).format(numberValue);
}

function formatSignedDecimal(value: string) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    return value;
  }

  return new Intl.NumberFormat('es-CL', {
    maximumFractionDigits: 3,
    minimumFractionDigits: 0,
    signDisplay: 'exceptZero',
  }).format(numberValue);
}
