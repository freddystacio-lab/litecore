import { useQuery } from '@tanstack/react-query';
import {
  Camera,
  CirclePlus,
  Clock3,
  FileClock,
  Loader2,
  Paperclip,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  listActivity,
  type ActivityLog,
  type ActivityLogEntityType,
  type BusinessSettings,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { lowerLabel } from '../hooks/useBusinessLabels';
import { ResourceDialog, useDialogPresence } from './ResourceDialog';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  formatDateTime,
  useRedirectOnUnauthorized,
} from '../pages/resource-utils';

type ActivityTimelineProps = {
  entityId: string;
  entityLabel: string;
  entityType: ActivityLogEntityType;
  isClosing?: boolean;
  isOpen?: boolean;
  labels: BusinessSettings['labels'];
  onClose?: () => void;
  subject: string;
  triggerVariant?: 'button' | 'icon' | 'none';
};

type ActivityMetadataItem = {
  label: string;
  value: string;
};

const statusLabels: Record<string, string> = {
  CANCELLED: 'Cancelado',
  COMPLETED: 'Completado',
  CONFIRMED: 'Confirmado',
  DONE: 'Completado',
  FEMALE: 'Hembra',
  INACTIVE: 'Inactivo',
  MALE: 'Macho',
  NO_SHOW: 'No asistió',
  PENDING: 'Pendiente',
  SCHEDULED: 'Agendado',
  UNKNOWN: 'Sin informar',
};

export function ActivityTimeline({
  entityId,
  entityLabel,
  entityType,
  isClosing,
  isOpen,
  labels,
  onClose,
  subject,
  triggerVariant = 'icon',
}: ActivityTimelineProps) {
  const auth = useAuth();
  const dialog = useDialogPresence<true>();
  const token = auth.session?.accessToken;
  const timelineIsOpen = isOpen ?? Boolean(dialog.value);
  const handleClose = onClose ?? dialog.close;
  const activityQuery = useQuery({
    enabled: Boolean(token && timelineIsOpen),
    queryFn: () => listActivity(token!, entityType, entityId),
    queryKey: ['activity', entityType, entityId],
    staleTime: 0,
  });

  useRedirectOnUnauthorized(activityQuery.error);

  return (
    <>
      {triggerVariant !== 'none' ? (
        <button
          className={
            triggerVariant === 'button'
              ? 'button button--secondary activity-trigger'
              : 'icon-button activity-trigger'
          }
          type="button"
          title={`Ver historial de ${lowerLabel(entityLabel)}`}
          aria-label={`Ver historial de ${lowerLabel(entityLabel)}`}
          onClick={() => dialog.open(true)}
        >
          <FileClock size={17} aria-hidden="true" />
          {triggerVariant === 'button' ? 'Ver historial' : null}
        </button>
      ) : null}

      {timelineIsOpen ? (
        <ResourceDialog
          title={`Historial de ${lowerLabel(entityLabel)}`}
          subtitle={subject}
          isClosing={isClosing ?? dialog.isClosing}
          onClose={handleClose}
        >
          <div className="activity-toolbar">
            <div>
              <strong>Actividad visible</strong>
              <span>Acciones útiles para el equipo, de la más reciente a la más antigua.</span>
            </div>
            <button
              className="button button--secondary"
              type="button"
              disabled={activityQuery.isFetching}
              onClick={() => void activityQuery.refetch()}
            >
              {activityQuery.isFetching ? (
                <Loader2 className="spin" size={17} aria-hidden="true" />
              ) : (
                <RefreshCw size={17} aria-hidden="true" />
              )}
              Actualizar
            </button>
          </div>

          {activityQuery.isLoading ? (
            <LoadingState label="Cargando historial" />
          ) : activityQuery.isError ? (
            <ErrorState
              error={activityQuery.error}
              fallback="No se pudo cargar el historial."
            />
          ) : activityQuery.data?.length ? (
            <ol className="activity-timeline">
              {activityQuery.data.map((activity) => (
                <ActivityTimelineItem
                  key={activity.id}
                  activity={activity}
                  labels={labels}
                />
              ))}
            </ol>
          ) : (
            <EmptyState title="Sin actividad visible">
              Las próximas acciones sobre este registro aparecerán aquí.
            </EmptyState>
          )}
        </ResourceDialog>
      ) : null}
    </>
  );
}

function ActivityTimelineItem({
  activity,
  labels,
}: {
  activity: ActivityLog;
  labels: BusinessSettings['labels'];
}) {
  const metadataItems = getActivityMetadataItems(activity.metadata, labels);
  const actionKind = getActionKind(activity.action);

  return (
    <li className={`activity-item activity-item--${actionKind}`}>
      <div className="activity-item__marker" aria-hidden="true">
        <ActivityIcon action={activity.action} />
      </div>
      <article className="activity-item__card">
        <div className="activity-item__heading">
          <div>
            <span className="activity-action">
              {getActionLabel(activity.action)}
            </span>
            <h3>{applyBusinessLabels(activity.title, labels)}</h3>
          </div>
          <time dateTime={activity.createdAt}>
            <Clock3 size={14} aria-hidden="true" />
            {formatDateTime(activity.createdAt)}
          </time>
        </div>

        {activity.description ? (
          <p>{applyBusinessLabels(activity.description, labels)}</p>
        ) : null}

        <div className="activity-item__actor">
          <UserRound size={15} aria-hidden="true" />
          <span>
            {activity.actorUser?.name ??
              (activity.actorUserId ? 'Usuario no disponible' : 'Sistema')}
          </span>
        </div>

        {metadataItems.length ? (
          <dl className="activity-metadata">
            {metadataItems.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </article>
    </li>
  );
}

function ActivityIcon({ action }: { action: string }) {
  if (action.includes('primary_photo')) {
    return <Camera size={17} />;
  }

  if (action.includes('custom_field')) {
    return <SlidersHorizontal size={17} />;
  }

  if (action.includes('attachment')) {
    return <Paperclip size={17} />;
  }

  if (action.endsWith('.created')) {
    return <CirclePlus size={17} />;
  }

  if (action.endsWith('.deleted') || action.endsWith('.deactivated')) {
    return <Trash2 size={17} />;
  }

  return <Pencil size={17} />;
}

function getActionKind(action: string) {
  if (action.endsWith('.deleted') || action.endsWith('.deactivated')) {
    return 'deleted';
  }

  if (action.endsWith('.created') || action.endsWith('.uploaded')) {
    return 'created';
  }

  return 'updated';
}

function getActionLabel(action: string) {
  if (action.includes('primary_photo')) {
    return 'Foto principal';
  }

  if (action.includes('custom_field')) {
    return 'Campos personalizados';
  }

  if (action.includes('attachment')) {
    return 'Archivo adjunto';
  }

  if (action.endsWith('.created')) {
    return 'Creación';
  }

  if (action.endsWith('.deleted')) {
    return 'Eliminación';
  }

  if (action.endsWith('.deactivated')) {
    return 'Desactivación';
  }

  return 'Actualización';
}

function getActivityMetadataItems(
  metadata: Record<string, unknown> | null,
  labels: BusinessSettings['labels'],
) {
  if (!metadata) {
    return [];
  }

  const items: ActivityMetadataItem[] = [];
  const changedFields = toStringArray(metadata.changedFields)
    .map((field) => getFieldLabel(field, labels))
    .filter((field): field is string => Boolean(field));

  if (changedFields.length) {
    items.push({
      label: 'Campos modificados',
      value: changedFields.join(', '),
    });
  }

  pushMetadataItem(items, metadata.status, 'Estado', formatStatus);
  pushMetadataItem(items, metadata.sex, 'Sexo', formatStatus);
  pushMetadataItem(items, metadata.durationMinutes, 'Duración', (value) =>
    typeof value === 'number' ? `${value} min` : null,
  );
  pushMetadataItem(items, metadata.active, 'Registro activo', formatBoolean);
  pushMetadataItem(items, metadata.category, 'Tipo de archivo', formatCategory);
  pushMetadataItem(items, metadata.isPrimary, 'Archivo principal', formatBoolean);
  pushMetadataItem(items, metadata.sizeBytes, 'Tamaño', formatFileSize);
  pushMetadataItem(items, metadata.savedCount, 'Campos guardados', formatNumber);
  pushMetadataItem(items, metadata.createdCount, 'Campos creados', formatNumber);
  pushMetadataItem(items, metadata.updatedCount, 'Campos actualizados', formatNumber);
  pushMetadataItem(items, metadata.clearedCount, 'Campos limpiados', formatNumber);

  const presenceFields: Array<[string, string]> = [
    ['hasAddress', 'Dirección informada'],
    ['hasAppointment', `${labels.appointment} asociada`],
    ['hadAppointment', `Tenía ${lowerLabel(labels.appointment)} asociada`],
    ['hasBirthDate', 'Fecha de nacimiento informada'],
    ['hasBreed', 'Raza informada'],
    ['hasCreatedBy', 'Responsable informado'],
    ['hasDescription', 'Descripción informada'],
    ['hasDiagnosis', 'Diagnóstico informado'],
    ['hasEmail', 'Email informado'],
    ['hasNotes', 'Notas informadas'],
    ['hasPrice', 'Precio informado'],
    ['hasReason', 'Motivo informado'],
    ['hasService', `${labels.service} asociado`],
    ['hasTreatment', 'Tratamiento informado'],
    ['hasWeightKg', 'Peso informado'],
  ];

  for (const [key, label] of presenceFields) {
    pushMetadataItem(items, metadata[key], label, formatBoolean);
  }

  return items;
}

function pushMetadataItem(
  items: ActivityMetadataItem[],
  value: unknown,
  label: string,
  formatter: (value: unknown) => string | null,
) {
  const formattedValue = formatter(value);

  if (formattedValue !== null) {
    items.push({ label, value: formattedValue });
  }
}

function formatBoolean(value: unknown) {
  return typeof value === 'boolean' ? (value ? 'Sí' : 'No') : null;
}

function formatNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
    ? String(value)
    : null;
}

function formatStatus(value: unknown) {
  return typeof value === 'string'
    ? statusLabels[value] ?? null
    : null;
}

function formatCategory(value: unknown) {
  const labels: Record<string, string> = {
    CONSENT: 'Consentimiento',
    DOCUMENT: 'Documento',
    EXAM: 'Examen',
    OTHER: 'Otro',
    PHOTO: 'Foto',
    PRESCRIPTION: 'Receta',
  };

  return typeof value === 'string' ? labels[value] ?? null : null;
}

function formatFileSize(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }

  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${Math.round(value / 1024)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function toStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function getFieldLabel(
  field: string,
  labels: BusinessSettings['labels'],
): string | null {
  const fieldLabels: Record<string, string> = {
    active: 'Estado activo',
    address: 'Dirección',
    appointmentId: labels.appointment,
    birthDate: 'Fecha de nacimiento',
    breed: 'Raza',
    createdById: 'Responsable',
    description: 'Descripción',
    diagnosis: 'Diagnóstico',
    dueAt: 'Fecha',
    email: 'Email',
    endAt: 'Hora de término',
    firstName: 'Nombre',
    lastName: 'Apellido',
    name: 'Nombre',
    notes: 'Notas',
    petId: labels.pet,
    phone: 'Teléfono',
    priceCents: 'Precio',
    reason: 'Motivo',
    serviceId: labels.service,
    sex: 'Sexo',
    startAt: 'Hora de inicio',
    status: 'Estado',
    title: 'Título',
    treatment: 'Tratamiento',
    tutorId: labels.tutor,
    weightKg: 'Peso',
  };

  return fieldLabels[field] ?? null;
}

function applyBusinessLabels(
  value: string,
  labels: BusinessSettings['labels'],
) {
  const replacements: Array<[RegExp, string]> = [
    [/\bficha clinica\b/gi, lowerLabel(labels.clinicalRecord)],
    [/\brecordatorio\b/gi, lowerLabel(labels.reminder)],
    [/\bservicio\b/gi, lowerLabel(labels.service)],
    [/\bmascota\b/gi, lowerLabel(labels.pet)],
    [/\btutor\b/gi, lowerLabel(labels.tutor)],
    [/\bcita\b/gi, lowerLabel(labels.appointment)],
  ];

  return replacements.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    value,
  );
}
