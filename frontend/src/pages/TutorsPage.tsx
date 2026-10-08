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
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  customersApi,
  type CustomFieldValuesResponse,
  type Customer,
  type CustomerInput,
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
  formatDateTime,
  optionalText,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';
import {
  CustomFieldValuesEditor,
  CustomFieldValuesSummary,
  getCompatibleCustomFieldValues,
} from './custom-fields-ui';

const tutorSchema = z.object({
  address: z.string().trim().max(200, 'Maximo 200 caracteres.'),
  email: z
    .string()
    .trim()
    .max(254, 'Maximo 254 caracteres.')
    .refine((value) => !value || z.string().email().safeParse(value).success, {
      message: 'Ingresa un email valido.',
    }),
  firstName: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre.')
    .max(80, 'Maximo 80 caracteres.'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Ingresa el apellido.')
    .max(80, 'Maximo 80 caracteres.'),
  notes: z.string().trim().max(1000, 'Maximo 1000 caracteres.'),
  phone: z
    .string()
    .trim()
    .min(1, 'Ingresa el telefono.')
    .max(40, 'Maximo 40 caracteres.'),
});

type TutorFormValues = z.infer<typeof tutorSchema>;

type TutorDialogState =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      tutor: Customer;
    };

export function TutorsPage() {
  const auth = useAuth();
  const { labels, plurals } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const dialog = useDialogPresence<TutorDialogState>();
  const deleteDialog = useDialogPresence<Customer>();
  const customValuesDialog = useDialogPresence<Customer>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const customValuesTarget = customValuesDialog.value;

  const tutorsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => customersApi.list(token!, search),
    queryKey: ['tutors', search],
  });

  const saveMutation = useMutation({
    mutationFn: (input: CustomerInput) => {
      if (dialogState?.mode === 'edit') {
        return customersApi.update(token!, dialogState.tutor.id, input);
      }

      return customersApi.create(token!, input);
    },
    onSuccess: async () => {
      dialog.close();
      await queryClient.invalidateQueries({ queryKey: ['tutors'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (tutor: Customer) => customersApi.delete(token!, tutor.id),
    onSuccess: async () => {
      deleteDialog.close();
      await queryClient.invalidateQueries({ queryKey: ['tutors'] });
    },
  });

  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);

  const tutors = tutorsQuery.data ?? [];
  const customFieldValueQueries = useQueries({
    queries: tutors.map((tutor) => ({
      enabled: Boolean(token),
      queryFn: () => getCompatibleCustomFieldValues(token!, 'CUSTOMER', tutor.id),
      queryKey: ['custom-field-values', 'CUSTOMER', tutor.id, 'compatible'],
    })),
  });
  const customValuesByTutorId = useMemo(
    () => buildCustomValuesByTutorId(customFieldValueQueries),
    [customFieldValueQueries],
  );
  const customValuesError = customFieldValueQueries.find(
    (query) => query.error,
  )?.error;

  useRedirectOnUnauthorized(customValuesError);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchDraft.trim());
  }

  function clearSearch() {
    setSearchDraft('');
    setSearch('');
  }

  return (
    <div className="resource-page">
      <section className="page-heading">
        <div>
          <p>Clientes</p>
          <h1>{plurals.tutor}</h1>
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
          Crear {lowerLabel(labels.tutor)}
        </button>
      </section>

      <section className="resource-panel">
        <form className="resource-toolbar" onSubmit={handleSearchSubmit}>
          <div className="toolbar-summary">
            <strong>{tutors.length}</strong>
            <span>
              {search
                ? 'resultados'
                : `${lowerLabel(plurals.tutor)} registrados`}
            </span>
          </div>
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Buscar tutores</span>
            <input
              placeholder="Buscar por nombre o apellido"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
            />
          </label>
          <button className="button button--secondary" type="submit">
            <Search size={17} aria-hidden="true" />
            Buscar
          </button>
          {search ? (
            <button
              className="button button--secondary"
              type="button"
              onClick={clearSearch}
            >
              <X size={17} aria-hidden="true" />
              Limpiar
            </button>
          ) : null}
          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void tutorsQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'CUSTOMER'],
              });
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </form>

        {tutorsQuery.isLoading ? (
          <LoadingState label={`Cargando ${lowerLabel(plurals.tutor)}`} />
        ) : tutorsQuery.isError ? (
          <ErrorState
            error={tutorsQuery.error}
            fallback={`No se pudieron cargar los ${lowerLabel(plurals.tutor)}.`}
          />
        ) : tutors.length === 0 ? (
          <EmptyState
            title={search ? 'Sin resultados' : `Todavia no hay ${lowerLabel(plurals.tutor)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.tutor)}
              </button>
            }
          >
            {search
              ? 'Ajusta la busqueda o limpia el filtro para ver todos los registros.'
              : `Crea el primer ${lowerLabel(labels.tutor)} para poder asociar ${lowerLabel(plurals.pet)} y ${lowerLabel(plurals.appointment)}.`}
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Contacto</th>
                  <th>Direccion</th>
                  <th>Personalizados</th>
                  <th>Actualizado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {tutors.map((tutor, index) => {
                  const customValuesQuery = customFieldValueQueries[index];

                  return (
                    <tr key={tutor.id}>
                      <td>
                        <strong>
                          {tutor.firstName} {tutor.lastName}
                        </strong>
                        {tutor.notes ? <small>{tutor.notes}</small> : null}
                      </td>
                      <td>
                        <span>{tutor.phone}</span>
                        <small>{optionalText(tutor.email)}</small>
                      </td>
                      <td>{optionalText(tutor.address)}</td>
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
                          response={customValuesByTutorId.get(tutor.id)}
                        />
                      </td>
                      <td>{formatDateTime(tutor.updatedAt)}</td>
                      <td>
                        <div className="row-actions">
                          <ActivityTimeline
                            entityId={tutor.id}
                            entityLabel={labels.tutor}
                            entityType="CUSTOMER"
                            labels={labels}
                            subject={`${tutor.firstName} ${tutor.lastName}`}
                          />
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar campos personalizados"
                            aria-label="Editar campos personalizados"
                            onClick={() => customValuesDialog.open(tutor)}
                          >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={`Editar ${lowerLabel(labels.tutor)}`}
                            aria-label={`Editar ${lowerLabel(labels.tutor)}`}
                            onClick={() => {
                              saveMutation.reset();
                              dialog.open({ mode: 'edit', tutor });
                            }}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--danger"
                            type="button"
                            title={`Eliminar ${lowerLabel(labels.tutor)}`}
                            aria-label={`Eliminar ${lowerLabel(labels.tutor)}`}
                            onClick={() => {
                              deleteMutation.reset();
                              deleteDialog.open(tutor);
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
              ? `Editar ${lowerLabel(labels.tutor)}`
              : `Crear ${lowerLabel(labels.tutor)}`
          }
          subtitle="Datos de contacto del responsable."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <TutorForm
            error={saveMutation.error}
            initialTutor={
              dialogState.mode === 'edit' ? dialogState.tutor : undefined
            }
            isSaving={saveMutation.isPending}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {deleteTarget ? (
        <ResourceDialog
          title={`Eliminar ${lowerLabel(labels.tutor)}`}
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
            Vas a eliminar a{' '}
            <strong>
              {deleteTarget.firstName} {deleteTarget.lastName}
            </strong>
            . Si tiene {lowerLabel(plurals.pet)} asociadas, el backend bloqueara
            la operacion.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
                fallback={`No se pudo eliminar el ${lowerLabel(labels.tutor)}.`}
            />
          ) : null}
        </ResourceDialog>
      ) : null}

      {customValuesTarget ? (
        <ResourceDialog
          title="Campos personalizados"
          subtitle={`${customValuesTarget.firstName} ${customValuesTarget.lastName}`}
          isClosing={customValuesDialog.isClosing}
          onClose={customValuesDialog.close}
        >
          <CustomFieldValuesEditor
            entityId={customValuesTarget.id}
            entityType="CUSTOMER"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function TutorForm({
  error,
  initialTutor,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  initialTutor?: Customer;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: CustomerInput) => void;
}) {
  const form = useForm<TutorFormValues>({
    defaultValues: getTutorFormDefaults(initialTutor),
    resolver: zodResolver(tutorSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset(getTutorFormDefaults(initialTutor));
  }, [initialTutor, reset]);

  function submit(values: TutorFormValues) {
    onSubmit({
      address: toNullableString(values.address),
      email: toNullableString(values.email),
      firstName: values.firstName,
      lastName: values.lastName,
      notes: toNullableString(values.notes),
      phone: values.phone,
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="tutor-first-name">Nombre</label>
          <input id="tutor-first-name" {...register('firstName')} />
          {formState.errors.firstName ? (
            <p className="field-error">{formState.errors.firstName.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="tutor-last-name">Apellido</label>
          <input id="tutor-last-name" {...register('lastName')} />
          {formState.errors.lastName ? (
            <p className="field-error">{formState.errors.lastName.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="tutor-phone">Telefono</label>
          <input id="tutor-phone" {...register('phone')} />
          {formState.errors.phone ? (
            <p className="field-error">{formState.errors.phone.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="tutor-email">Email</label>
          <input id="tutor-email" type="email" {...register('email')} />
          {formState.errors.email ? (
            <p className="field-error">{formState.errors.email.message}</p>
          ) : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="tutor-address">Direccion</label>
        <input id="tutor-address" {...register('address')} />
        {formState.errors.address ? (
          <p className="field-error">{formState.errors.address.message}</p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="tutor-notes">Notas</label>
        <textarea id="tutor-notes" rows={4} {...register('notes')} />
        {formState.errors.notes ? (
          <p className="field-error">{formState.errors.notes.message}</p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el tutor." />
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
        <button className="button button--primary" type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : null}
          Guardar
        </button>
      </div>
    </form>
  );
}

function getTutorFormDefaults(tutor?: Customer): TutorFormValues {
  return {
    address: tutor?.address ?? '',
    email: tutor?.email ?? '',
    firstName: tutor?.firstName ?? '',
    lastName: tutor?.lastName ?? '',
    notes: tutor?.notes ?? '',
    phone: tutor?.phone ?? '',
  };
}

function buildCustomValuesByTutorId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByTutorId = new Map<string, CustomFieldValuesResponse>();

  for (const query of queries) {
    if (query.data) {
      valuesByTutorId.set(query.data.entityId, query.data);
    }
  }

  return valuesByTutorId;
}
