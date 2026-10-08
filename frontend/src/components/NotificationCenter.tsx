import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  Check,
  Inbox,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  dismissNotification,
  listNotifications,
  markNotificationRead,
  type NotificationCategory,
  type NotificationListFilter,
  type NotificationResponse,
  type NotificationSeverity,
  type NotificationStatus,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { formatDateTime, getApiErrorMessage } from '../pages/resource-utils';

const CATEGORY_OPTIONS: Array<{
  label: string;
  value: NotificationCategory;
}> = [
  { label: 'Agenda', value: 'AGENDA' },
  { label: 'Recordatorios', value: 'REMINDERS' },
  { label: 'Inventario', value: 'INVENTORY' },
  { label: 'Ventas y pagos', value: 'SALES_PAYMENTS' },
  { label: 'Caja', value: 'CASH_REGISTER' },
  { label: 'Documentos', value: 'DOCUMENTS' },
  { label: 'Seguridad', value: 'SECURITY' },
  { label: 'Sistema', value: 'SYSTEM' },
];

const SEVERITY_OPTIONS: Array<{
  label: string;
  value: NotificationSeverity;
}> = [
  { label: 'Info', value: 'INFO' },
  { label: 'Requiere accion', value: 'ACTION_REQUIRED' },
  { label: 'Alerta', value: 'WARNING' },
  { label: 'Critica', value: 'CRITICAL' },
];

const STATUS_OPTIONS: Array<{
  label: string;
  value: NotificationStatus;
}> = [
  { label: 'No leidas', value: 'UNREAD' },
  { label: 'Leidas', value: 'READ' },
  { label: 'Descartadas', value: 'DISMISSED' },
];

export function NotificationCenter() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const token = auth.session?.accessToken ?? '';
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<NotificationListFilter>({
    limit: 20,
  });

  const unreadQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () =>
      listNotifications(token, {
        limit: 100,
        status: 'UNREAD',
      }),
    queryKey: ['notifications', 'unread-count'],
    refetchInterval: 60_000,
  });

  const notificationsQuery = useQuery({
    enabled: Boolean(token) && isOpen,
    queryFn: () => listNotifications(token, filters),
    queryKey: ['notifications', 'list', filters],
  });

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      markNotificationRead(token, notificationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
  const dismissMutation = useMutation({
    mutationFn: (notificationId: string) =>
      dismissNotification(token, notificationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = unreadQuery.data?.length ?? 0;
  const hasUnread = unreadCount > 0;
  const actionError =
    getMutationErrorText(
      markReadMutation.error,
      'No fue posible marcar la notificacion.',
    ) ||
    getMutationErrorText(
      dismissMutation.error,
      'No fue posible descartar la notificacion.',
    );

  const panelTitle = useMemo(() => {
    if (hasUnread) {
      return `${unreadCount} notificacion${unreadCount === 1 ? '' : 'es'} no leida${unreadCount === 1 ? '' : 's'}`;
    }

    return 'Centro de notificaciones';
  }, [hasUnread, unreadCount]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  return (
    <div className="notification-center" ref={containerRef}>
      <button
        className={`icon-button notification-trigger ${
          hasUnread ? 'notification-trigger--active' : ''
        }`}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={panelTitle}
        title={panelTitle}
        onClick={() => setIsOpen((current) => !current)}
      >
        <Bell size={19} aria-hidden="true" />
        {hasUnread ? (
          <span className="notification-trigger__badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <section
          className="notification-panel"
          role="dialog"
          aria-label="Centro de notificaciones"
        >
          <header className="notification-panel__header">
            <div>
              <span>Centro</span>
              <strong>Notificaciones</strong>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Cerrar notificaciones"
              title="Cerrar notificaciones"
              onClick={() => setIsOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="notification-filters" aria-label="Filtros">
            <label>
              <span>Estado</span>
              <select
                value={filters.status ?? ''}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    status: event.target.value
                      ? (event.target.value as NotificationStatus)
                      : undefined,
                  }))
                }
              >
                <option value="">Todos</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Categoria</span>
              <select
                value={filters.category ?? ''}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    category: event.target.value
                      ? (event.target.value as NotificationCategory)
                      : undefined,
                  }))
                }
              >
                <option value="">Todas</option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Severidad</span>
              <select
                value={filters.severity ?? ''}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    severity: event.target.value
                      ? (event.target.value as NotificationSeverity)
                      : undefined,
                  }))
                }
              >
                <option value="">Todas</option>
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {actionError ? (
            <div className="notification-panel__error" role="alert">
              {actionError}
            </div>
          ) : null}

          <div className="notification-panel__body">
            {notificationsQuery.isLoading ? (
              <div className="notification-state">
                <Loader2 className="spin" size={18} aria-hidden="true" />
                <span>Cargando notificaciones</span>
              </div>
            ) : null}

            {notificationsQuery.isError ? (
              <div className="notification-state notification-state--error">
                <AlertTriangle size={20} aria-hidden="true" />
                <strong>
                  {getNotificationErrorMessage(notificationsQuery.error)}
                </strong>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => void notificationsQuery.refetch()}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  Reintentar
                </button>
              </div>
            ) : null}

            {!notificationsQuery.isLoading &&
            !notificationsQuery.isError &&
            notificationsQuery.data?.length === 0 ? (
              <div className="notification-state notification-state--empty">
                <Inbox size={22} aria-hidden="true" />
                <strong>Sin notificaciones</strong>
                <span>No hay avisos que coincidan con los filtros.</span>
              </div>
            ) : null}

            {!notificationsQuery.isLoading &&
            !notificationsQuery.isError &&
            notificationsQuery.data?.length ? (
              <ul className="notification-list">
                {notificationsQuery.data.map((notification) => (
                  <NotificationListItem
                    key={notification.id}
                    notification={notification}
                    isMarkingRead={
                      markReadMutation.isPending &&
                      markReadMutation.variables === notification.id
                    }
                    isDismissing={
                      dismissMutation.isPending &&
                      dismissMutation.variables === notification.id
                    }
                    onDismiss={() => dismissMutation.mutate(notification.id)}
                    onMarkRead={() => markReadMutation.mutate(notification.id)}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function NotificationListItem({
  isDismissing,
  isMarkingRead,
  notification,
  onDismiss,
  onMarkRead,
}: {
  isDismissing: boolean;
  isMarkingRead: boolean;
  notification: NotificationResponse;
  onDismiss: () => void;
  onMarkRead: () => void;
}) {
  const isUnread = notification.status === 'UNREAD';
  const isDismissed = notification.status === 'DISMISSED';

  return (
    <li
      className={`notification-item ${
        isUnread ? 'notification-item--unread' : ''
      }`}
    >
      <div className="notification-item__main">
        <div className="notification-item__badges">
          <span
            className={`notification-chip notification-chip--${notification.severity.toLowerCase()}`}
          >
            {getSeverityLabel(notification.severity)}
          </span>
          <span className="notification-chip">
            {getCategoryLabel(notification.category)}
          </span>
          <span className="notification-chip">
            {getStatusLabel(notification.status)}
          </span>
        </div>
        <strong>{notification.title}</strong>
        {notification.summary ? <p>{notification.summary}</p> : null}
        <time dateTime={notification.createdAt}>
          {formatDateTime(notification.createdAt)}
        </time>
      </div>

      <div className="notification-item__actions">
        {isUnread ? (
          <button
            className="icon-button"
            type="button"
            aria-label="Marcar como leida"
            title="Marcar como leida"
            disabled={isMarkingRead || isDismissing}
            onClick={onMarkRead}
          >
            {isMarkingRead ? (
              <Loader2 className="spin" size={16} aria-hidden="true" />
            ) : (
              <Check size={16} aria-hidden="true" />
            )}
          </button>
        ) : null}
        {!isDismissed ? (
          <button
            className="icon-button icon-button--danger"
            type="button"
            aria-label="Descartar"
            title="Descartar"
            disabled={isDismissing || isMarkingRead}
            onClick={onDismiss}
          >
            {isDismissing ? (
              <Loader2 className="spin" size={16} aria-hidden="true" />
            ) : (
              <X size={16} aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
    </li>
  );
}

function getNotificationErrorMessage(error: unknown) {
  const message = getApiErrorMessage(
    error,
    'No fue posible cargar las notificaciones.',
  );

  if (message.includes('Se requiere rol ADMIN')) {
    return 'No tienes permiso para ver estas notificaciones.';
  }

  return message;
}

function getCategoryLabel(category: NotificationCategory) {
  return (
    CATEGORY_OPTIONS.find((option) => option.value === category)?.label ??
    category
  );
}

function getSeverityLabel(severity: NotificationSeverity) {
  return (
    SEVERITY_OPTIONS.find((option) => option.value === severity)?.label ??
    severity
  );
}

function getStatusLabel(status: NotificationStatus) {
  return STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

function getMutationErrorText(error: unknown, fallback: string) {
  return error ? getApiErrorMessage(error, fallback) : null;
}
