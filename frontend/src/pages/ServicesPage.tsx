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
  createService,
  deleteService,
  getCustomFieldValues,
  listServices,
  updateService,
  type CustomFieldValuesResponse,
  type Service,
  type ServiceInput,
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
} from './custom-fields-ui';

const serviceSchema = z.object({
  active: z.boolean(),
  description: z.string().trim().max(500, 'Maximo 500 caracteres.'),
  durationMinutes: z
    .string()
    .trim()
    .min(1, 'Ingresa la duracion.')
    .refine((value) => Number.isInteger(Number(value)), {
      message: 'Ingresa minutos completos.',
    })
    .refine((value) => Number(value) >= 1 && Number(value) <= 1440, {
      message: 'La duracion debe estar entre 1 y 1440 minutos.',
    }),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre.')
    .max(120, 'Maximo 120 caracteres.'),
  price: z
    .string()
    .trim()
    .refine((value) => value === '' || Number.isFinite(Number(value)), {
      message: 'Ingresa un precio valido.',
    })
    .refine(
      (value) => value === '' || (Number(value) >= 0 && Number(value) <= 9_999_999.99),
      {
        message: 'El precio debe estar entre 0 y 9.999.999,99.',
      },
    ),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

type ServiceDialogState =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      service: Service;
    };

export function ServicesPage() {
  const auth = useAuth();
  const { labels, plurals, settingsQuery } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const dialog = useDialogPresence<ServiceDialogState>();
  const deleteDialog = useDialogPresence<Service>();
  const customValuesDialog = useDialogPresence<Service>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const customValuesTarget = customValuesDialog.value;

  const servicesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listServices(token!),
    queryKey: ['services'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: ServiceInput) => {
      if (dialogState?.mode === 'edit') {
        return updateService(token!, dialogState.service.id, input);
      }

      return createService(token!, input);
    },
    onSuccess: async () => {
      dialog.close();
      await queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (service: Service) => deleteService(token!, service.id),
    onSuccess: async () => {
      deleteDialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['services'] }),
        queryClient.invalidateQueries({
          queryKey: ['custom-field-values', 'SERVICE'],
        }),
      ]);
    },
  });

  useRedirectOnUnauthorized(servicesQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);

  const services = servicesQuery.data ?? [];
  const customFieldValueQueries = useQueries({
    queries: services.map((service) => ({
      enabled: Boolean(token),
      queryFn: () => getCustomFieldValues(token!, 'SERVICE', service.id),
      queryKey: ['custom-field-values', 'SERVICE', service.id],
    })),
  });
  const customValuesByServiceId = useMemo(
    () => buildCustomValuesByServiceId(customFieldValueQueries),
    [customFieldValueQueries],
  );
  const customValuesError = customFieldValueQueries.find(
    (query) => query.error,
  )?.error;

  useRedirectOnUnauthorized(customValuesError);

  const currencyCode =
    settingsQuery.data?.localization.currencyCode ?? 'CLP';

  return (
    <div className="resource-page">
      <section className="page-heading">
        <div>
          <p>Catalogo</p>
          <h1>{plurals.service}</h1>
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
          Crear {lowerLabel(labels.service)}
        </button>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{services.length}</strong>
            <span>{lowerLabel(plurals.service)} registrados</span>
          </div>
          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void servicesQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'SERVICE'],
              });
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </div>

        {servicesQuery.isLoading ? (
          <LoadingState label={`Cargando ${lowerLabel(plurals.service)}`} />
        ) : servicesQuery.isError ? (
          <ErrorState
            error={servicesQuery.error}
            fallback={`No se pudieron cargar los ${lowerLabel(plurals.service)}.`}
          />
        ) : services.length === 0 ? (
          <EmptyState
            title={`Todavia no hay ${lowerLabel(plurals.service)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.service)}
              </button>
            }
          >
            Crea el primer servicio para mantener disponible el catalogo de
            atenciones.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Duracion</th>
                  <th>Precio</th>
                  <th>Estado</th>
                  <th>Personalizados</th>
                  <th>Actualizado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {services.map((service, index) => {
                  const customValuesQuery = customFieldValueQueries[index];

                  return (
                    <tr key={service.id}>
                      <td>
                        <strong>{service.name}</strong>
                        <small>{optionalText(service.description)}</small>
                      </td>
                      <td>{service.durationMinutes} min</td>
                      <td>{formatPrice(service.priceCents, currencyCode)}</td>
                      <td>
                        <span
                          className={`status-chip ${
                            service.active
                              ? 'status-chip--active'
                              : 'status-chip--inactive'
                          }`}
                        >
                          {service.active ? 'Activo' : 'Inactivo'}
                        </span>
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
                          response={customValuesByServiceId.get(service.id)}
                        />
                      </td>
                      <td>{formatDateTime(service.updatedAt)}</td>
                      <td>
                        <div className="row-actions">
                          <ActivityTimeline
                            entityId={service.id}
                            entityLabel={labels.service}
                            entityType="SERVICE"
                            labels={labels}
                            subject={service.name}
                          />
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar campos personalizados"
                            aria-label="Editar campos personalizados"
                            onClick={() => customValuesDialog.open(service)}
                          >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={`Editar ${lowerLabel(labels.service)}`}
                            aria-label={`Editar ${lowerLabel(labels.service)}`}
                            onClick={() => {
                              saveMutation.reset();
                              dialog.open({ mode: 'edit', service });
                            }}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--danger"
                            type="button"
                            title={`Eliminar ${lowerLabel(labels.service)}`}
                            aria-label={`Eliminar ${lowerLabel(labels.service)}`}
                            onClick={() => {
                              deleteMutation.reset();
                              deleteDialog.open(service);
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
              ? `Editar ${lowerLabel(labels.service)}`
              : `Crear ${lowerLabel(labels.service)}`
          }
          subtitle="Datos operativos del servicio agendable."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <ServiceForm
            currencyCode={currencyCode}
            error={saveMutation.error}
            initialService={
              dialogState.mode === 'edit' ? dialogState.service : undefined
            }
            isSaving={saveMutation.isPending}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {deleteTarget ? (
        <ResourceDialog
          title={`Eliminar ${lowerLabel(labels.service)}`}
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
            Vas a eliminar <strong>{deleteTarget.name}</strong>. Si tiene citas
            asociadas, el backend bloqueara la operacion.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
              fallback={`No se pudo eliminar el ${lowerLabel(labels.service)}.`}
            />
          ) : null}
        </ResourceDialog>
      ) : null}

      {customValuesTarget ? (
        <ResourceDialog
          title="Campos personalizados"
          subtitle={customValuesTarget.name}
          isClosing={customValuesDialog.isClosing}
          onClose={customValuesDialog.close}
        >
          <CustomFieldValuesEditor
            entityId={customValuesTarget.id}
            entityType="SERVICE"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function ServiceForm({
  currencyCode,
  error,
  initialService,
  isSaving,
  onCancel,
  onSubmit,
}: {
  currencyCode: string;
  error: unknown;
  initialService?: Service;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: ServiceInput) => void;
}) {
  const form = useForm<ServiceFormValues>({
    defaultValues: getServiceFormDefaults(initialService),
    resolver: zodResolver(serviceSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset(getServiceFormDefaults(initialService));
  }, [initialService, reset]);

  function submit(values: ServiceFormValues) {
    onSubmit({
      active: values.active,
      description: toNullableString(values.description),
      durationMinutes: Number(values.durationMinutes),
      name: values.name,
      priceCents: values.price === '' ? null : Math.round(Number(values.price) * 100),
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="service-name">Nombre</label>
          <input id="service-name" {...register('name')} />
          {formState.errors.name ? (
            <p className="field-error">{formState.errors.name.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="service-duration">Duracion en minutos</label>
          <input
            id="service-duration"
            inputMode="numeric"
            min="1"
            max="1440"
            type="number"
            {...register('durationMinutes')}
          />
          {formState.errors.durationMinutes ? (
            <p className="field-error">
              {formState.errors.durationMinutes.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="service-price">Precio ({currencyCode})</label>
          <input
            id="service-price"
            inputMode="decimal"
            min="0"
            step="0.01"
            type="number"
            {...register('price')}
          />
          {formState.errors.price ? (
            <p className="field-error">{formState.errors.price.message}</p>
          ) : null}
        </div>

        <label className="toggle-field toggle-field--inline">
          <input type="checkbox" {...register('active')} />
          <span aria-hidden="true" />
          <strong>Servicio activo</strong>
        </label>
      </div>

      <div className="field">
        <label htmlFor="service-description">Descripcion</label>
        <textarea id="service-description" rows={4} {...register('description')} />
        {formState.errors.description ? (
          <p className="field-error">{formState.errors.description.message}</p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el servicio." />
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

function getServiceFormDefaults(service?: Service): ServiceFormValues {
  return {
    active: service?.active ?? true,
    description: service?.description ?? '',
    durationMinutes: String(service?.durationMinutes ?? 30),
    name: service?.name ?? '',
    price:
      service?.priceCents === null || service?.priceCents === undefined
        ? ''
        : String(service.priceCents / 100),
  };
}

function formatPrice(priceCents: number | null, currencyCode: string) {
  if (priceCents === null) {
    return 'No informado';
  }

  try {
    return new Intl.NumberFormat('es-CL', {
      currency: currencyCode,
      style: 'currency',
    }).format(priceCents / 100);
  } catch {
    return `${currencyCode} ${priceCents / 100}`;
  }
}

function buildCustomValuesByServiceId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByServiceId = new Map<string, CustomFieldValuesResponse>();

  for (const query of queries) {
    if (query.data) {
      valuesByServiceId.set(query.data.entityId, query.data);
    }
  }

  return valuesByServiceId;
}
