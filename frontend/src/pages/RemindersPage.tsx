import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  createReminder,
  deleteReminder,
  getCustomFieldValues,
  listAppointments,
  listPets,
  listReminders,
  updateReminder,
  type Appointment,
  type CustomFieldValuesResponse,
  type Pet,
  type Reminder,
  type ReminderInput,
  type ReminderStatus,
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
} from './custom-fields-ui';

const reminderStatusLabels: Record<ReminderStatus, string> = {
  CANCELLED: 'Cancelado',
  DONE: 'Completado',
  PENDING: 'Pendiente',
};

const reminderSchema = z.object({
  appointmentId: z.string(),
  dueAt: z.string().min(1, 'Ingresa la fecha del recordatorio.'),
  notes: z.string().trim().max(1000, 'Maximo 1000 caracteres.'),
  petId: z.string().min(1, 'Selecciona una mascota.'),
  status: z.enum(['PENDING', 'DONE', 'CANCELLED']),
  title: z
    .string()
    .trim()
    .min(1, 'Ingresa el titulo.')
    .max(120, 'Maximo 120 caracteres.'),
});

type ReminderFormValues = z.infer<typeof reminderSchema>;

type ReminderDialogState =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      reminder: Reminder;
    };

export function RemindersPage() {
  const auth = useAuth();
  const { labels, plurals } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const dialog = useDialogPresence<ReminderDialogState>();
  const deleteDialog = useDialogPresence<Reminder>();
  const customValuesDialog = useDialogPresence<Reminder>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const customValuesTarget = customValuesDialog.value;

  const remindersQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listReminders(token!),
    queryKey: ['reminders'],
  });

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'lookup'],
  });

  const appointmentsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listAppointments(token!),
    queryKey: ['appointments', 'lookup'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: ReminderInput) => {
      if (dialogState?.mode === 'edit') {
        return updateReminder(token!, dialogState.reminder.id, input);
      }

      return createReminder(token!, input);
    },
    onSuccess: async () => {
      dialog.close();
      await queryClient.invalidateQueries({ queryKey: ['reminders'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (reminder: Reminder) => deleteReminder(token!, reminder.id),
    onSuccess: async () => {
      deleteDialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reminders'] }),
        queryClient.invalidateQueries({
          queryKey: ['custom-field-values', 'REMINDER'],
        }),
      ]);
    },
  });

  useRedirectOnUnauthorized(remindersQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(appointmentsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);

  const reminders = remindersQuery.data ?? [];
  const pets = petsQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const petsById = useMemo(() => buildPetsById(pets), [pets]);
  const appointmentsById = useMemo(
    () => buildAppointmentsById(appointments),
    [appointments],
  );
  const customFieldValueQueries = useQueries({
    queries: reminders.map((reminder) => ({
      enabled: Boolean(token),
      queryFn: () => getCustomFieldValues(token!, 'REMINDER', reminder.id),
      queryKey: ['custom-field-values', 'REMINDER', reminder.id],
    })),
  });
  const customValuesByReminderId = useMemo(
    () => buildCustomValuesByReminderId(customFieldValueQueries),
    [customFieldValueQueries],
  );
  const customValuesError = customFieldValueQueries.find(
    (query) => query.error,
  )?.error;

  useRedirectOnUnauthorized(customValuesError);

  return (
    <div className="resource-page">
      <section className="page-heading">
        <div>
          <p>Seguimiento</p>
          <h1>{plurals.reminder}</h1>
        </div>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            saveMutation.reset();
            dialog.open({ mode: 'create' });
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Crear {lowerLabel(labels.reminder)}
        </button>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{reminders.length}</strong>
            <span>{lowerLabel(plurals.reminder)} registrados</span>
          </div>
          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void remindersQuery.refetch();
              void petsQuery.refetch();
              void appointmentsQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'REMINDER'],
              });
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </div>

        {remindersQuery.isLoading ? (
          <LoadingState label={`Cargando ${lowerLabel(plurals.reminder)}`} />
        ) : remindersQuery.isError ? (
          <ErrorState
            error={remindersQuery.error}
            fallback={`No se pudieron cargar los ${lowerLabel(plurals.reminder)}.`}
          />
        ) : reminders.length === 0 ? (
          <EmptyState
            title={`Todavia no hay ${lowerLabel(plurals.reminder)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.reminder)}
              </button>
            }
          >
            Crea el primer recordatorio vinculado a una mascota.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Recordatorio</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>{labels.pet}</th>
                  <th>{labels.appointment} asociada</th>
                  <th>Personalizados</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {reminders.map((reminder, index) => {
                  const appointment = reminder.appointmentId
                    ? appointmentsById.get(reminder.appointmentId)
                    : undefined;
                  const customValuesQuery = customFieldValueQueries[index];

                  return (
                    <tr key={reminder.id}>
                      <td>
                        <strong>{reminder.title}</strong>
                        <small>{optionalText(reminder.notes)}</small>
                      </td>
                      <td>
                        <strong>{formatDateTime(reminder.dueAt)}</strong>
                        <small>
                          Actualizado {formatDateTime(reminder.updatedAt)}
                        </small>
                      </td>
                      <td>
                        <span
                          className={`status-chip status-chip--${reminder.status.toLowerCase()}`}
                        >
                          {reminderStatusLabels[reminder.status]}
                        </span>
                      </td>
                      <td>{getPetName(petsById, reminder.petId)}</td>
                      <td>
                        {appointment ? (
                          <>
                            <span>{formatDateTime(appointment.startAt)}</span>
                            <small>{optionalText(appointment.reason)}</small>
                          </>
                        ) : (
                          'No asociada'
                        )}
                      </td>
                      <td>
                        <CustomFieldValuesSummary
                          error={customValuesQuery?.error}
                          isLoading={
                            Boolean(customValuesQuery?.isLoading) ||
                            Boolean(
                              customValuesQuery?.isFetching &&
                                !customValuesQuery.data,
                            )
                          }
                          response={customValuesByReminderId.get(reminder.id)}
                        />
                      </td>
                      <td>
                        <div className="row-actions">
                          <ActivityTimeline
                            entityId={reminder.id}
                            entityLabel={labels.reminder}
                            entityType="REMINDER"
                            labels={labels}
                            subject={reminder.title}
                          />
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar campos personalizados"
                            aria-label="Editar campos personalizados"
                            onClick={() => customValuesDialog.open(reminder)}
                          >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={`Editar ${lowerLabel(labels.reminder)}`}
                            aria-label={`Editar ${lowerLabel(labels.reminder)}`}
                            onClick={() => {
                              saveMutation.reset();
                              dialog.open({ mode: 'edit', reminder });
                            }}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--danger"
                            type="button"
                            title={`Eliminar ${lowerLabel(labels.reminder)}`}
                            aria-label={`Eliminar ${lowerLabel(labels.reminder)}`}
                            onClick={() => {
                              deleteMutation.reset();
                              deleteDialog.open(reminder);
                            }}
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
          </div>
        )}
      </section>

      {dialogState ? (
        <ResourceDialog
          title={
            dialogState.mode === 'edit'
              ? `Editar ${lowerLabel(labels.reminder)}`
              : `Crear ${lowerLabel(labels.reminder)}`
          }
          subtitle="Seguimiento operativo con estado y fecha."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <ReminderForm
            appointments={appointments}
            error={saveMutation.error}
            initialReminder={
              dialogState.mode === 'edit' ? dialogState.reminder : undefined
            }
            isSaving={saveMutation.isPending}
            labels={labels}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
            pets={pets}
          />
        </ResourceDialog>
      ) : null}

      {deleteTarget ? (
        <ResourceDialog
          title={`Eliminar ${lowerLabel(labels.reminder)}`}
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
            Vas a eliminar <strong>{deleteTarget.title}</strong>.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
              fallback={`No se pudo eliminar el ${lowerLabel(labels.reminder)}.`}
            />
          ) : null}
        </ResourceDialog>
      ) : null}

      {customValuesTarget ? (
        <ResourceDialog
          title="Campos personalizados"
          subtitle={customValuesTarget.title}
          isClosing={customValuesDialog.isClosing}
          onClose={customValuesDialog.close}
        >
          <CustomFieldValuesEditor
            entityId={customValuesTarget.id}
            entityType="REMINDER"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function ReminderForm({
  appointments,
  error,
  initialReminder,
  isSaving,
  labels,
  onCancel,
  onSubmit,
  pets,
}: {
  appointments: Appointment[];
  error: unknown;
  initialReminder?: Reminder;
  isSaving: boolean;
  labels: {
    appointment: string;
    pet: string;
    reminder: string;
  };
  onCancel: () => void;
  onSubmit: (input: ReminderInput) => void;
  pets: Pet[];
}) {
  const form = useForm<ReminderFormValues>({
    defaultValues: getReminderFormDefaults(initialReminder, pets),
    resolver: zodResolver(reminderSchema),
  });
  const { formState, handleSubmit, register, reset, setValue, watch } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);
  const selectedPetId = watch('petId');
  const selectedAppointmentId = watch('appointmentId');
  const matchingAppointments = appointments.filter(
    (appointment) => appointment.petId === selectedPetId,
  );

  useEffect(() => {
    reset(getReminderFormDefaults(initialReminder, pets));
  }, [initialReminder, pets, reset]);

  useEffect(() => {
    const selectedAppointment = appointments.find(
      (appointment) => appointment.id === selectedAppointmentId,
    );

    if (selectedAppointment && selectedAppointment.petId !== selectedPetId) {
      setValue('appointmentId', '', { shouldDirty: true });
    }
  }, [appointments, selectedAppointmentId, selectedPetId, setValue]);

  function submit(values: ReminderFormValues) {
    onSubmit({
      appointmentId: toNullableString(values.appointmentId),
      dueAt: dateTimeInputToIso(values.dueAt),
      notes: toNullableString(values.notes),
      petId: values.petId,
      status: values.status,
      title: values.title,
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      {pets.length === 0 ? (
        <div className="form-alert" role="alert">
          Necesitas crear una {lowerLabel(labels.pet)} antes de registrar un{' '}
          {lowerLabel(labels.reminder)}.
        </div>
      ) : null}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="reminder-title">Titulo</label>
          <input id="reminder-title" {...register('title')} />
          {formState.errors.title ? (
            <p className="field-error">{formState.errors.title.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="reminder-due-at">Fecha</label>
          <input
            id="reminder-due-at"
            type="datetime-local"
            {...register('dueAt')}
          />
          {formState.errors.dueAt ? (
            <p className="field-error">{formState.errors.dueAt.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--three">
        <div className="field">
          <label htmlFor="reminder-pet">{labels.pet}</label>
          <select id="reminder-pet" {...register('petId')}>
            <option value="">Seleccionar {lowerLabel(labels.pet)}</option>
            {pets.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name} - {pet.species}
              </option>
            ))}
          </select>
          {formState.errors.petId ? (
            <p className="field-error">{formState.errors.petId.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="reminder-appointment">{labels.appointment}</label>
          <select id="reminder-appointment" {...register('appointmentId')}>
            <option value="">Sin {lowerLabel(labels.appointment)}</option>
            {matchingAppointments.map((appointment) => (
              <option key={appointment.id} value={appointment.id}>
                {formatDateTime(appointment.startAt)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="reminder-status">Estado</label>
          <select id="reminder-status" {...register('status')}>
            {Object.entries(reminderStatusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="reminder-notes">Notas</label>
        <textarea id="reminder-notes" rows={4} {...register('notes')} />
        {formState.errors.notes ? (
          <p className="field-error">{formState.errors.notes.message}</p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el recordatorio." />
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

function getReminderFormDefaults(
  reminder: Reminder | undefined,
  pets: Pet[],
): ReminderFormValues {
  const defaultRange = getDefaultAppointmentRange();

  return {
    appointmentId: reminder?.appointmentId ?? '',
    dueAt: reminder
      ? toDateTimeInputValue(reminder.dueAt)
      : defaultRange.startAt,
    notes: reminder?.notes ?? '',
    petId: reminder?.petId ?? pets[0]?.id ?? '',
    status: reminder?.status ?? 'PENDING',
    title: reminder?.title ?? '',
  };
}

function buildPetsById(pets: Pet[]) {
  return new Map(pets.map((pet) => [pet.id, pet]));
}

function getPetName(petsById: Map<string, Pet>, petId: string) {
  return petsById.get(petId)?.name ?? petId;
}

function buildAppointmentsById(appointments: Appointment[]) {
  return new Map(appointments.map((appointment) => [appointment.id, appointment]));
}

function buildCustomValuesByReminderId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByReminderId = new Map<string, CustomFieldValuesResponse>();

  for (const query of queries) {
    if (query.data) {
      valuesByReminderId.set(query.data.entityId, query.data);
    }
  }

  return valuesByReminderId;
}
