import esLocale from '@fullcalendar/core/locales/es';
import type {
  DateSelectArg,
  DatesSetArg,
  EventClickArg,
  EventContentArg,
  EventDropArg,
  EventInput,
} from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, {
  type DateClickArg,
  type EventResizeDoneArg,
} from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  CalendarDays,
  FileClock,
  List,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import {
  bookingsApi,
  listPets,
  listTutors,
  startWorkSessionFromAppointment,
  type AppointmentStatus,
  type Booking,
  type BookingLegacyInput,
  type BookingRangeInput,
  type BusinessSettings,
  type CustomFieldValuesResponse,
  type Pet,
  type Tutor,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { ActivityTimeline } from '../components/ActivityTimeline';
import {
  ResourceDialog,
  useDialogPresence,
} from '../components/ResourceDialog';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import { lowerLabel, useBusinessLabels } from '../hooks/useBusinessLabels';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  dateTimeInputToIso,
  formatDateTime,
  getDefaultAppointmentRange,
  optionalText,
  toDateTimeInputValue,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';
import {
  CustomFieldValuesEditor,
  CustomFieldValuesSummary,
  getCompatibleCustomFieldValues,
} from './custom-fields-ui';

const appointmentStatusLabels: Record<AppointmentStatus, string> = {
  CANCELLED: 'Cancelada',
  COMPLETED: 'Completada',
  CONFIRMED: 'Confirmada',
  NO_SHOW: 'No asistio',
  SCHEDULED: 'Agendada',
};

const appointmentSchema = z
  .object({
    endAt: z.string().min(1, 'Ingresa la hora de termino.'),
    petId: z.string().min(1, 'Selecciona una mascota.'),
    reason: z.string().trim().max(500, 'Maximo 500 caracteres.'),
    startAt: z.string().min(1, 'Ingresa la hora de inicio.'),
    status: z.enum([
      'SCHEDULED',
      'CONFIRMED',
      'COMPLETED',
      'CANCELLED',
      'NO_SHOW',
    ]),
  })
  .refine((values) => new Date(values.endAt) > new Date(values.startAt), {
    message: 'La hora de termino debe ser posterior al inicio.',
    path: ['endAt'],
  });

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

type AppointmentDialogState =
  | {
      initialRange?: AppointmentFormRange;
      mode: 'create';
    }
  | {
      appointment: Booking;
      mode: 'edit';
    };

type AppointmentFormRange = {
  endAt: string;
  startAt: string;
};

type AppointmentViewMode = 'calendar' | 'list';

type AppointmentEventProps = {
  petName: string;
  reason: string;
  status: AppointmentStatus;
  tutorName: string;
};

export function AppointmentsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { labels, plurals } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const dialog = useDialogPresence<AppointmentDialogState>();
  const deleteDialog = useDialogPresence<Booking>();
  const historyDialog = useDialogPresence<Booking>();
  const customValuesDialog = useDialogPresence<Booking>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const historyTarget = historyDialog.value;
  const customValuesTarget = customValuesDialog.value;
  const [viewMode, setViewMode] = useState<AppointmentViewMode>('calendar');
  const [calendarRange, setCalendarRange] =
    useState<BookingRangeInput | null>(null);
  const [calendarActionError, setCalendarActionError] =
    useState<unknown>(null);

  const appointmentsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => bookingsApi.list(token!, calendarRange ?? undefined),
    queryKey: [
      'appointments',
      calendarRange?.from ?? 'all',
      calendarRange?.to ?? 'all',
    ],
  });

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'lookup'],
  });

  const tutorsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listTutors(token!),
    queryKey: ['tutors', 'lookup'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: BookingLegacyInput) => {
      if (dialogState?.mode === 'edit') {
        return bookingsApi.update(token!, dialogState.appointment.id, input);
      }

      return bookingsApi.create(token!, input);
    },
    onSuccess: async () => {
      setCalendarActionError(null);
      dialog.close();
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
  });

  const moveMutation = useMutation({
    mutationFn: (input: AppointmentFormRange & { id: string }) =>
      bookingsApi.update(token!, input.id, {
        endAt: input.endAt,
        startAt: input.startAt,
      }),
    onSuccess: async () => {
      setCalendarActionError(null);
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (appointment: Booking) =>
      bookingsApi.delete(token!, appointment.id),
    onSuccess: async () => {
      deleteDialog.close();
      await queryClient.invalidateQueries({ queryKey: ['appointments'] });
    },
  });

  const startWorkSessionMutation = useMutation({
    mutationFn: (appointment: Booking) =>
      startWorkSessionFromAppointment(token!, appointment.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
        queryClient.invalidateQueries({ queryKey: ['work-sessions'] }),
      ]);
      navigate('/work-sessions');
    },
  });

  useRedirectOnUnauthorized(appointmentsQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(moveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);
  useRedirectOnUnauthorized(startWorkSessionMutation.error);
  useRedirectOnUnauthorized(calendarActionError);

  const appointments = appointmentsQuery.data ?? [];
  const pets = petsQuery.data ?? [];
  const tutors = tutorsQuery.data ?? [];
  const customFieldValueQueries = useQueries({
    queries: appointments.map((appointment) => ({
      enabled: Boolean(token),
      queryFn: () =>
        getCompatibleCustomFieldValues(token!, 'BOOKING', appointment.id),
      queryKey: ['custom-field-values', 'BOOKING', appointment.id, 'compatible'],
    })),
  });
  const petsById = useMemo(() => buildPetsById(pets), [pets]);
  const tutorsById = useMemo(() => buildTutorsById(tutors), [tutors]);
  const appointmentsById = useMemo(
    () => buildAppointmentsById(appointments),
    [appointments],
  );
  const appointmentEvents = useMemo(
    () => buildAppointmentEvents(appointments, petsById, tutorsById),
    [appointments, petsById, tutorsById],
  );
  const customValuesByAppointmentId = useMemo(
    () => buildCustomValuesByAppointmentId(customFieldValueQueries),
    [customFieldValueQueries],
  );
  const customValuesError = customFieldValueQueries.find(
    (query) => query.error,
  )?.error;
  const isRefreshing =
    appointmentsQuery.isFetching || petsQuery.isFetching || tutorsQuery.isFetching;

  useRedirectOnUnauthorized(customValuesError);

  function handleOpenCreate(initialRange?: AppointmentFormRange) {
    saveMutation.reset();
    setCalendarActionError(null);
    dialog.open({
      initialRange,
      mode: 'create',
    });
  }

  function handleCalendarDateClick(arg: DateClickArg) {
    handleOpenCreate(getRangeFromDateClick(arg));
  }

  function handleCalendarSelect(arg: DateSelectArg) {
    handleOpenCreate(getRangeFromSelection(arg));
    arg.view.calendar.unselect();
  }

  function handleCalendarDatesSet(arg: DatesSetArg) {
    const nextRange = {
      from: arg.start.toISOString(),
      to: arg.end.toISOString(),
    };

    setCalendarActionError(null);
    setCalendarRange((currentRange) =>
      currentRange?.from === nextRange.from && currentRange?.to === nextRange.to
        ? currentRange
        : nextRange,
    );
  }

  function handleCalendarEventClick(arg: EventClickArg) {
    const appointment = appointmentsById.get(arg.event.id);

    if (!appointment) {
      return;
    }

    saveMutation.reset();
    setCalendarActionError(null);
    dialog.open({
      appointment,
      mode: 'edit',
    });
  }

  async function handleEventDrop(arg: EventDropArg) {
    await persistCalendarMove(arg.event.id, arg.event.start, arg.event.end, () =>
      arg.revert(),
    );
  }

  async function handleEventResize(arg: EventResizeDoneArg) {
    await persistCalendarMove(arg.event.id, arg.event.start, arg.event.end, () =>
      arg.revert(),
    );
  }

  async function persistCalendarMove(
    id: string,
    start: Date | null,
    end: Date | null,
    revert: () => void,
  ) {
    const appointment = appointmentsById.get(id);

    if (!appointment || !start) {
      revert();
      return;
    }

    const fallbackEnd = getEndAfterMove(start, appointment);
    const nextEnd = end ?? fallbackEnd;

    try {
      await moveMutation.mutateAsync({
        endAt: nextEnd.toISOString(),
        id,
        startAt: start.toISOString(),
      });
    } catch (error) {
      setCalendarActionError(error);
      revert();
    }
  }

  return (
    <div className="resource-page appointments-page">
      <section className="page-heading">
        <div>
          <p>Agenda</p>
          <h1>{plurals.appointment}</h1>
        </div>
        <button
          className="button button--primary"
          type="button"
          onClick={() => handleOpenCreate()}
        >
          <Plus size={17} aria-hidden="true" />
          Crear {lowerLabel(labels.appointment)}
        </button>
      </section>

      <section className="resource-panel appointments-panel">
        <div className="resource-toolbar appointments-toolbar">
          <div className="toolbar-summary">
            <strong>{appointments.length}</strong>
            <span>{lowerLabel(plurals.appointment)} visibles</span>
          </div>

          <div
            className="segmented-control"
            aria-label={`Vista de ${lowerLabel(plurals.appointment)}`}
          >
            <button
              className={`segmented-control__item ${
                viewMode === 'calendar' ? 'segmented-control__item--active' : ''
              }`}
              type="button"
              onClick={() => {
                setCalendarActionError(null);
                setViewMode('calendar');
              }}
            >
              <CalendarDays size={16} aria-hidden="true" />
              Calendario
            </button>
            <button
              className={`segmented-control__item ${
                viewMode === 'list' ? 'segmented-control__item--active' : ''
              }`}
              type="button"
              onClick={() => {
                setCalendarActionError(null);
                setViewMode('list');
              }}
            >
              <List size={16} aria-hidden="true" />
              Lista
            </button>
          </div>

          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              setCalendarActionError(null);
              void appointmentsQuery.refetch();
              void petsQuery.refetch();
              void tutorsQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'BOOKING'],
              });
            }}
          >
            {isRefreshing ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <RefreshCw size={17} aria-hidden="true" />
            )}
            Refrescar
          </button>
        </div>

        {calendarActionError ? (
          <div className="calendar-feedback">
            <FormAlert
              error={calendarActionError}
              fallback="No se pudo actualizar la cita en el calendario."
            />
          </div>
        ) : null}

        {appointmentsQuery.isLoading ? (
          <LoadingState label={`Cargando ${lowerLabel(plurals.appointment)}`} />
        ) : appointmentsQuery.isError ? (
          <ErrorState
            error={appointmentsQuery.error}
            fallback={`No se pudieron cargar las ${lowerLabel(plurals.appointment)}.`}
          />
        ) : viewMode === 'calendar' ? (
          <div className="calendar-shell">
            <FullCalendar
              allDaySlot={false}
              businessHours={{
                daysOfWeek: [1, 2, 3, 4, 5, 6],
                endTime: '19:00',
                startTime: '08:00',
              }}
              buttonText={{
                day: 'Dia',
                month: 'Mes',
                today: 'Hoy',
                week: 'Semana',
              }}
              dateClick={handleCalendarDateClick}
              datesSet={handleCalendarDatesSet}
              dayMaxEvents={3}
              editable
              eventClick={handleCalendarEventClick}
              eventContent={renderAppointmentEventContent}
              eventDrop={handleEventDrop}
              eventResizableFromStart
              eventResize={handleEventResize}
              events={appointmentEvents}
              expandRows
              firstDay={1}
              headerToolbar={{
                center: 'title',
                left: 'prev,next today',
                right: 'dayGridMonth,timeGridWeek,timeGridDay',
              }}
              height="auto"
              initialView="timeGridWeek"
              locale={esLocale}
              nowIndicator
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              select={handleCalendarSelect}
              selectable
              selectMirror
              slotDuration="00:30:00"
              slotMaxTime="20:00:00"
              slotMinTime="07:00:00"
            />
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            title={`Todavia no hay ${lowerLabel(plurals.appointment)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => handleOpenCreate()}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.appointment)}
              </button>
            }
          >
            Agenda la primera {lowerLabel(labels.appointment)} vinculada a{' '}
            {articleFor(labels.pet)} {lowerLabel(labels.pet)} existente.
          </EmptyState>
        ) : (
          <AppointmentTable
            appointments={appointments}
            customFieldValueQueries={customFieldValueQueries}
            customValuesByAppointmentId={customValuesByAppointmentId}
            labels={labels}
            onCustomFields={(appointment) => customValuesDialog.open(appointment)}
            onDelete={(appointment) => {
              deleteMutation.reset();
              deleteDialog.open(appointment);
            }}
            onEdit={(appointment) => {
              saveMutation.reset();
              dialog.open({
                appointment,
                mode: 'edit',
              });
            }}
            onStartWorkSession={(appointment) =>
              startWorkSessionMutation.mutate(appointment)
            }
            petsById={petsById}
            startWorkSessionError={startWorkSessionMutation.error}
            startingWorkSessionId={
              startWorkSessionMutation.variables?.id ?? null
            }
            tutorsById={tutorsById}
          />
        )}
      </section>

      {dialogState ? (
        <ResourceDialog
          title={
            dialogState.mode === 'edit'
              ? `Editar ${lowerLabel(labels.appointment)}`
              : `Crear ${lowerLabel(labels.appointment)}`
          }
          subtitle="Registro de horario y estado de la cita."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <AppointmentForm
            error={saveMutation.error}
            initialAppointment={
              dialogState.mode === 'edit' ? dialogState.appointment : undefined
            }
            initialRange={
              dialogState.mode === 'create' ? dialogState.initialRange : undefined
            }
            isSaving={saveMutation.isPending}
            labels={labels}
            onCancel={dialog.close}
            onOpenCustomFields={(appointment) => {
              dialog.forceClose();
              customValuesDialog.open(appointment);
            }}
            onOpenHistory={(appointment) => {
              dialog.forceClose();
              historyDialog.open(appointment);
            }}
            onSubmit={(input) => saveMutation.mutate(input)}
            pets={pets}
            tutorsById={tutorsById}
          />
        </ResourceDialog>
      ) : null}

      {deleteTarget ? (
        <ResourceDialog
          title={`Eliminar ${lowerLabel(labels.appointment)}`}
          subtitle="Confirma antes de eliminar el registro."
          isClosing={deleteDialog.isClosing}
          onClose={deleteDialog.close}
          footer={
            <>
              <button
                className="button button--secondary"
                type="button"
                onClick={deleteDialog.close}
              >
                Cancelar
              </button>
              <button
                className="button button--danger"
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget)}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="spin" size={17} aria-hidden="true" />
                ) : (
                  <Trash2 size={17} aria-hidden="true" />
                )}
                Eliminar
              </button>
            </>
          }
        >
          <p className="modal-copy">
            Vas a eliminar la {lowerLabel(labels.appointment)} del{' '}
            <strong>{formatDateTime(deleteTarget.startAt)}</strong>. Si tiene
            recordatorios asociados, el backend bloqueara la operacion.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
              fallback={`No se pudo eliminar la ${lowerLabel(labels.appointment)}.`}
            />
          ) : null}
        </ResourceDialog>
      ) : null}

      {historyTarget ? (
        <ActivityTimeline
          entityId={historyTarget.id}
          entityLabel={labels.appointment}
          entityType="BOOKING"
          isClosing={historyDialog.isClosing}
          isOpen
          labels={labels}
          onClose={historyDialog.close}
          subject={`${getPetName(pets, historyTarget.petId)} · ${formatDateTime(historyTarget.startAt)}`}
          triggerVariant="none"
        />
      ) : null}

      {customValuesTarget ? (
        <ResourceDialog
          title="Campos personalizados"
          subtitle={`${getPetName(pets, customValuesTarget.petId)} - ${formatDateTime(customValuesTarget.startAt)}`}
          isClosing={customValuesDialog.isClosing}
          onClose={customValuesDialog.close}
        >
          <CustomFieldValuesEditor
            entityId={customValuesTarget.id}
            entityType="BOOKING"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function AppointmentTable({
  appointments,
  customFieldValueQueries,
  customValuesByAppointmentId,
  labels,
  onCustomFields,
  onDelete,
  onEdit,
  onStartWorkSession,
  petsById,
  startingWorkSessionId,
  startWorkSessionError,
  tutorsById,
}: {
  appointments: Booking[];
  customFieldValueQueries: Array<{
    data?: CustomFieldValuesResponse;
    error: unknown;
    isFetching: boolean;
    isLoading: boolean;
  }>;
  customValuesByAppointmentId: Map<string, CustomFieldValuesResponse>;
  labels: BusinessSettings['labels'];
  onCustomFields: (appointment: Booking) => void;
  onDelete: (appointment: Booking) => void;
  onEdit: (appointment: Booking) => void;
  onStartWorkSession: (appointment: Booking) => void;
  petsById: Map<string, Pet>;
  startingWorkSessionId: string | null;
  startWorkSessionError: unknown;
  tutorsById: Map<string, Tutor>;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Horario</th>
            <th>{labels.pet}</th>
            <th>Motivo</th>
            <th>Estado</th>
            <th>Personalizados</th>
            <th>Actualizado</th>
            <th aria-label="Acciones" />
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment, index) => {
            const pet = petsById.get(appointment.petId);
            const tutor = pet ? tutorsById.get(pet.tutorId) : undefined;
            const customValuesQuery = customFieldValueQueries[index];

            return (
              <tr key={appointment.id}>
                <td>
                  <strong>{formatDateTime(appointment.startAt)}</strong>
                  <small>Termina {formatDateTime(appointment.endAt)}</small>
                </td>
                <td>
                  <span>{pet?.name ?? appointment.petId}</span>
                  <small>{getTutorName(tutor)}</small>
                </td>
                <td>{optionalText(appointment.reason)}</td>
                <td>
                  <span
                    className={`status-chip status-chip--${appointment.status.toLowerCase()}`}
                  >
                    {appointmentStatusLabels[appointment.status]}
                  </span>
                </td>
                <td>
                  <CustomFieldValuesSummary
                    error={customValuesQuery?.error}
                    isLoading={
                      Boolean(customValuesQuery?.isLoading) ||
                      Boolean(
                        customValuesQuery?.isFetching && !customValuesQuery.data,
                      )
                    }
                    response={customValuesByAppointmentId.get(appointment.id)}
                  />
                </td>
                <td>{formatDateTime(appointment.updatedAt)}</td>
                <td>
                  <div className="row-actions">
                    <ActivityTimeline
                      entityId={appointment.id}
                      entityLabel={labels.appointment}
                      entityType="BOOKING"
                      labels={labels}
                      subject={`${pet?.name ?? appointment.petId} · ${formatDateTime(appointment.startAt)}`}
                    />
                    <button
                      className="icon-button"
                      type="button"
                      title="Iniciar atencion"
                      aria-label="Iniciar atencion"
                      disabled={
                        !isWorkSessionStartable(appointment) ||
                        startingWorkSessionId === appointment.id
                      }
                      onClick={() => onStartWorkSession(appointment)}
                    >
                      {startingWorkSessionId === appointment.id ? (
                        <Loader2 className="spin" size={17} aria-hidden="true" />
                      ) : (
                        <Stethoscope size={17} aria-hidden="true" />
                      )}
                    </button>
                    <button
                      className="icon-button"
                      type="button"
                      title="Editar campos personalizados"
                      aria-label="Editar campos personalizados"
                      onClick={() => onCustomFields(appointment)}
                    >
                      <SlidersHorizontal size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="icon-button"
                      type="button"
                      title={`Editar ${lowerLabel(labels.appointment)}`}
                      aria-label={`Editar ${lowerLabel(labels.appointment)}`}
                      onClick={() => onEdit(appointment)}
                    >
                      <Pencil size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      title={`Eliminar ${lowerLabel(labels.appointment)}`}
                      aria-label={`Eliminar ${lowerLabel(labels.appointment)}`}
                      onClick={() => onDelete(appointment)}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {startWorkSessionError ? (
        <div className="table-feedback">
          <FormAlert
            error={startWorkSessionError}
            fallback="No se pudo iniciar la atencion desde la cita."
          />
        </div>
      ) : null}
    </div>
  );
}

function AppointmentForm({
  error,
  initialAppointment,
  initialRange,
  isSaving,
  labels,
  onCancel,
  onOpenCustomFields,
  onOpenHistory,
  onSubmit,
  pets,
  tutorsById,
}: {
  error: unknown;
  initialAppointment?: Booking;
  initialRange?: AppointmentFormRange;
  isSaving: boolean;
  labels: BusinessSettings['labels'];
  onCancel: () => void;
  onOpenCustomFields: (appointment: Booking) => void;
  onOpenHistory: (appointment: Booking) => void;
  onSubmit: (input: BookingLegacyInput) => void;
  pets: Pet[];
  tutorsById: Map<string, Tutor>;
}) {
  const form = useForm<AppointmentFormValues>({
    defaultValues: getAppointmentFormDefaults(
      initialAppointment,
      pets,
      initialRange,
    ),
    resolver: zodResolver(appointmentSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset(getAppointmentFormDefaults(initialAppointment, pets, initialRange));
  }, [initialAppointment, initialRange, pets, reset]);

  function submit(values: AppointmentFormValues) {
    onSubmit({
      endAt: dateTimeInputToIso(values.endAt),
      petId: values.petId,
      reason: toNullableString(values.reason),
      startAt: dateTimeInputToIso(values.startAt),
      status: values.status,
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      {initialAppointment ? (
        <div className="activity-inline-action">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => onOpenCustomFields(initialAppointment)}
          >
            <SlidersHorizontal size={17} aria-hidden="true" />
            Campos personalizados
          </button>
          <button
            className="button button--secondary activity-trigger"
            type="button"
            onClick={() => onOpenHistory(initialAppointment)}
          >
            <FileClock size={17} aria-hidden="true" />
            Ver historial
          </button>
        </div>
      ) : null}

      {pets.length === 0 ? (
        <div className="form-alert" role="alert">
          Necesitas crear {articleFor(labels.pet)} {lowerLabel(labels.pet)} antes
          de registrar {lowerLabel(labels.appointment)}.
        </div>
      ) : null}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="appointment-start">Inicio</label>
          <input
            id="appointment-start"
            type="datetime-local"
            {...register('startAt')}
          />
          {formState.errors.startAt ? (
            <p className="field-error">{formState.errors.startAt.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="appointment-end">Termino</label>
          <input
            id="appointment-end"
            type="datetime-local"
            {...register('endAt')}
          />
          {formState.errors.endAt ? (
            <p className="field-error">{formState.errors.endAt.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="appointment-pet">{labels.pet}</label>
          <select id="appointment-pet" {...register('petId')}>
            <option value="">Seleccionar {lowerLabel(labels.pet)}</option>
            {pets.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name} - {getTutorName(tutorsById.get(pet.tutorId))}
              </option>
            ))}
          </select>
          {formState.errors.petId ? (
            <p className="field-error">{formState.errors.petId.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="appointment-status">Estado</label>
          <select id="appointment-status" {...register('status')}>
            {Object.entries(appointmentStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="appointment-reason">Motivo</label>
        <textarea id="appointment-reason" rows={4} {...register('reason')} />
        {formState.errors.reason ? (
          <p className="field-error">{formState.errors.reason.message}</p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar la cita." />
      ) : null}

      <div className="form-actions">
        <button
          className="button button--secondary"
          type="button"
          onClick={() => {
            if (confirmDiscard()) {
              onCancel();
            }
          }}
        >
          Cancelar
        </button>
        <button
          className="button button--primary"
          type="submit"
          disabled={isSaving || pets.length === 0}
        >
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : null}
          Guardar
        </button>
      </div>
    </form>
  );
}

function renderAppointmentEventContent(info: EventContentArg) {
  const props = info.event.extendedProps as AppointmentEventProps;

  return (
    <div className="calendar-event-content">
      <div className="calendar-event-content__top">
        <span>{info.timeText}</span>
        <em>{appointmentStatusLabels[props.status]}</em>
      </div>
      <strong>{props.petName}</strong>
      <small>{props.reason}</small>
    </div>
  );
}

function getAppointmentFormDefaults(
  appointment: Booking | undefined,
  pets: Pet[],
  initialRange?: AppointmentFormRange,
): AppointmentFormValues {
  const defaultRange = getDefaultAppointmentRange();
  const range = initialRange ?? defaultRange;

  return {
    endAt: appointment
      ? toDateTimeInputValue(appointment.endAt)
      : toDateTimeInputValue(range.endAt),
    petId: appointment?.petId ?? pets[0]?.id ?? '',
    reason: appointment?.reason ?? '',
    startAt: appointment
      ? toDateTimeInputValue(appointment.startAt)
      : toDateTimeInputValue(range.startAt),
    status: appointment?.status ?? 'SCHEDULED',
  };
}

function buildAppointmentEvents(
  appointments: Booking[],
  petsById: Map<string, Pet>,
  tutorsById: Map<string, Tutor>,
): EventInput[] {
  return appointments.map((appointment) => {
    const pet = petsById.get(appointment.petId);
    const tutor = pet ? tutorsById.get(pet.tutorId) : undefined;
    const petName = pet?.name ?? appointment.petId;
    const reason = optionalText(appointment.reason);

    return {
      classNames: [`calendar-event--${appointment.status.toLowerCase()}`],
      end: appointment.endAt,
      extendedProps: {
        petName,
        reason,
        status: appointment.status,
        tutorName: getTutorName(tutor),
      } satisfies AppointmentEventProps,
      id: appointment.id,
      start: appointment.startAt,
      title: `${petName} - ${reason}`,
    };
  });
}

function getRangeFromDateClick(arg: DateClickArg): AppointmentFormRange {
  const start = new Date(arg.date);

  if (arg.allDay) {
    start.setHours(9, 0, 0, 0);
  }

  const end = new Date(start);
  end.setMinutes(end.getMinutes() + 30);

  return {
    endAt: end.toISOString(),
    startAt: start.toISOString(),
  };
}

function getRangeFromSelection(arg: DateSelectArg): AppointmentFormRange {
  const start = new Date(arg.start);
  const end = new Date(arg.end);

  if (arg.allDay) {
    start.setHours(9, 0, 0, 0);
    end.setTime(start.getTime() + 30 * 60_000);
  }

  return {
    endAt: end.toISOString(),
    startAt: start.toISOString(),
  };
}

function getEndAfterMove(start: Date, appointment: Booking) {
  const originalStart = new Date(appointment.startAt);
  const originalEnd = new Date(appointment.endAt);
  const durationMs = Math.max(
    15 * 60_000,
    originalEnd.getTime() - originalStart.getTime(),
  );

  return new Date(start.getTime() + durationMs);
}

function buildPetsById(pets: Pet[]) {
  return new Map(pets.map((pet) => [pet.id, pet]));
}

function buildTutorsById(tutors: Tutor[]) {
  return new Map(tutors.map((tutor) => [tutor.id, tutor]));
}

function buildAppointmentsById(appointments: Booking[]) {
  return new Map(appointments.map((appointment) => [appointment.id, appointment]));
}

function buildCustomValuesByAppointmentId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByAppointmentId = new Map<string, CustomFieldValuesResponse>();

  for (const query of queries) {
    if (query.data) {
      valuesByAppointmentId.set(query.data.entityId, query.data);
    }
  }

  return valuesByAppointmentId;
}

function getTutorName(tutor: Tutor | undefined) {
  return tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor no encontrado';
}

function getPetName(pets: Pet[], petId: string) {
  return pets.find((pet) => pet.id === petId)?.name ?? petId;
}

function isWorkSessionStartable(appointment: Booking) {
  return appointment.status === 'SCHEDULED' || appointment.status === 'CONFIRMED';
}

function articleFor(label: string) {
  const normalizedLabel = lowerLabel(label).trim();
  return normalizedLabel.endsWith('a') ? 'una' : 'un';
}
