import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useForm,
  type UseFormRegisterReturn,
  type UseFormSetError,
} from 'react-hook-form';
import { z } from 'zod';
import {
  createCustomFieldDefinition,
  getCustomFieldValues,
  listCustomFieldDefinitions,
  setCustomFieldValues,
  updateCustomFieldDefinition,
  type CustomFieldDefinition,
  type CustomFieldDefinitionInput,
  type CustomFieldEntityType,
  type CustomFieldStoredValue,
  type CustomFieldType,
  type CustomFieldValueItem,
  type CustomFieldValuesResponse,
  type BusinessSettings,
} from '../api/vetlite-api';
import {
  ResourceDialog,
  useDialogPresence,
} from '../components/ResourceDialog';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import { useBusinessLabels } from '../hooks/useBusinessLabels';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  formatDateTime,
  useRedirectOnUnauthorized,
} from './resource-utils';

export const fallbackCustomFieldEntityLabels: Record<
  CustomFieldEntityType,
  string
> = {
  APPOINTMENT: 'Cita',
  BOOKING: 'Cita',
  CLINICAL_RECORD: 'Ficha clinica',
  CUSTOMER: 'Tutor',
  PET: 'Mascota',
  REMINDER: 'Recordatorio',
  SERVICE: 'Servicio',
  SUBJECT: 'Mascota',
  SUBJECT_RECORD: 'Ficha clinica',
  TUTOR: 'Tutor',
};

const legacyCustomFieldEntityTypes = [
  'TUTOR',
  'PET',
  'APPOINTMENT',
  'CLINICAL_RECORD',
] as const satisfies CustomFieldEntityType[];

const liteCoreCustomFieldEntityTypes = [
  'CUSTOMER',
  'SUBJECT',
  'BOOKING',
  'SUBJECT_RECORD',
] as const satisfies CustomFieldEntityType[];

const legacyToLiteCoreCustomFieldEntityType: Partial<
  Record<CustomFieldEntityType, CustomFieldEntityType>
> = {
  APPOINTMENT: 'BOOKING',
  CLINICAL_RECORD: 'SUBJECT_RECORD',
  PET: 'SUBJECT',
  TUTOR: 'CUSTOMER',
};

const liteCoreToLegacyCustomFieldEntityType: Partial<
  Record<CustomFieldEntityType, CustomFieldEntityType>
> = {
  BOOKING: 'APPOINTMENT',
  CUSTOMER: 'TUTOR',
  SUBJECT: 'PET',
  SUBJECT_RECORD: 'CLINICAL_RECORD',
};

const customFieldTypeLabels: Record<CustomFieldType, string> = {
  BOOLEAN: 'Si/No',
  DATE: 'Fecha',
  NUMBER: 'Numero',
  SELECT: 'Lista',
  TEXT: 'Texto',
};

const customFieldEntityOptions = [
  ...liteCoreCustomFieldEntityTypes,
  'SERVICE',
  'REMINDER',
] as const satisfies CustomFieldEntityType[];

const editableCustomFieldEntityOptions = [
  ...customFieldEntityOptions,
  ...legacyCustomFieldEntityTypes,
] as const satisfies CustomFieldEntityType[];

const customFieldTypeOptions = Object.keys(
  customFieldTypeLabels,
) as CustomFieldType[];

const definitionSchema = z
  .object({
    active: z.boolean(),
    entityType: z.enum([
      'TUTOR',
      'CUSTOMER',
      'PET',
      'SUBJECT',
      'APPOINTMENT',
      'BOOKING',
      'SERVICE',
      'CLINICAL_RECORD',
      'SUBJECT_RECORD',
      'REMINDER',
    ]),
    fieldType: z.enum(['TEXT', 'NUMBER', 'BOOLEAN', 'DATE', 'SELECT']),
    key: z
      .string()
      .trim()
      .min(1, 'Ingresa la clave.')
      .max(64, 'Maximo 64 caracteres.')
      .regex(/^[a-z][a-z0-9_]{1,63}$/, 'Usa minusculas, numeros y _.'),
    label: z
      .string()
      .trim()
      .min(1, 'Ingresa el label.')
      .max(120, 'Maximo 120 caracteres.'),
    optionsText: z.string().trim().max(7000, 'Maximo 50 opciones.'),
    required: z.boolean(),
    sortOrder: z
      .string()
      .trim()
      .refine((value) => value === '' || Number.isInteger(Number(value)), {
        message: 'Ingresa un entero.',
      })
      .refine(
        (value) =>
          value === '' || (Number(value) >= -9999 && Number(value) <= 9999),
        {
          message: 'El orden debe estar entre -9999 y 9999.',
        },
      ),
  })
  .superRefine((values, context) => {
    const options = parseOptions(values.optionsText);

    if (values.fieldType === 'SELECT' && options.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Agrega al menos una opcion.',
        path: ['optionsText'],
      });
    }

    if (options.length > 50) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximo 50 opciones.',
        path: ['optionsText'],
      });
    }

    if (new Set(options).size !== options.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Las opciones no pueden repetirse.',
        path: ['optionsText'],
      });
    }
  });

type DefinitionFormValues = z.infer<typeof definitionSchema>;

type DefinitionDialogState =
  | {
      mode: 'create';
    }
  | {
      definition: CustomFieldDefinition;
      mode: 'edit';
    };

type DefinitionEntityFilter = CustomFieldEntityType | 'ALL';
type DefinitionStatusFilter = 'ACTIVE' | 'ALL' | 'INACTIVE';

type CustomValuesFormValues = Record<string, string>;

export function CustomFieldDefinitionsAdmin({
  canEdit,
  token,
}: {
  canEdit: boolean;
  token?: string;
}) {
  const { labels } = useBusinessLabels();
  const queryClient = useQueryClient();
  const [entityFilter, setEntityFilter] =
    useState<DefinitionEntityFilter>('ALL');
  const [statusFilter, setStatusFilter] =
    useState<DefinitionStatusFilter>('ALL');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const dialog = useDialogPresence<DefinitionDialogState>();
  const dialogState = dialog.value;

  const definitionsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listCustomFieldDefinitions(token!),
    queryKey: ['custom-field-definitions'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: CustomFieldDefinitionInput) => {
      if (dialogState?.mode === 'edit') {
        return updateCustomFieldDefinition(
          token!,
          dialogState.definition.id,
          input,
        );
      }

      return createCustomFieldDefinition(token!, input);
    },
    onSuccess: async () => {
      setSuccessMessage('Campo personalizado guardado.');
      dialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['custom-field-definitions'] }),
        queryClient.invalidateQueries({ queryKey: ['custom-field-values'] }),
      ]);
    },
  });

  const activeMutation = useMutation({
    mutationFn: (definition: CustomFieldDefinition) =>
      updateCustomFieldDefinition(token!, definition.id, {
        active: !definition.active,
      }),
    onSuccess: async (definition) => {
      setSuccessMessage(
        definition.active
          ? 'Campo personalizado activado.'
          : 'Campo personalizado desactivado.',
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['custom-field-definitions'] }),
        queryClient.invalidateQueries({ queryKey: ['custom-field-values'] }),
      ]);
    },
  });

  useRedirectOnUnauthorized(definitionsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(activeMutation.error);

  const filteredDefinitions = useMemo(
    () =>
      filterDefinitions(
        definitionsQuery.data ?? [],
        entityFilter,
        statusFilter,
      ),
    [definitionsQuery.data, entityFilter, statusFilter],
  );
  const customFieldEntityLabels = useMemo(
    () => buildCustomFieldEntityLabels(labels),
    [labels],
  );

  return (
    <section className="resource-panel custom-fields-admin">
      <div className="resource-toolbar custom-fields-toolbar">
        <div className="toolbar-summary">
          <strong>{filteredDefinitions.length}</strong>
          <span>campos personalizados</span>
        </div>

        <label className="toolbar-select">
          <span>Entidad</span>
          <select
            value={entityFilter}
            onChange={(event) =>
              setEntityFilter(event.target.value as DefinitionEntityFilter)
            }
          >
            <option value="ALL">Todas</option>
            {customFieldEntityOptions.map((entityType) => (
              <option key={entityType} value={entityType}>
                {customFieldEntityLabels[entityType]}
              </option>
            ))}
          </select>
        </label>

        <label className="toolbar-select">
          <span>Estado</span>
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as DefinitionStatusFilter)
            }
          >
            <option value="ALL">Todos</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </select>
        </label>

        <button
          className="button button--secondary resource-toolbar__refresh"
          type="button"
          onClick={() => void definitionsQuery.refetch()}
        >
          <RefreshCw size={17} aria-hidden="true" />
          Refrescar
        </button>

        <button
          className="button button--primary"
          type="button"
          disabled={!canEdit}
          onClick={() => {
            setSuccessMessage(null);
            saveMutation.reset();
            dialog.open({ mode: 'create' });
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Crear campo
        </button>
      </div>

      {!canEdit ? (
        <div className="permission-note" role="alert">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>Se requiere rol ADMIN para administrar campos personalizados.</span>
        </div>
      ) : null}

      {successMessage ? (
        <div className="success-note" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {activeMutation.error ? (
        <div className="calendar-feedback">
          <FormAlert
            error={activeMutation.error}
            fallback="No se pudo cambiar el estado del campo personalizado."
          />
        </div>
      ) : null}

      {definitionsQuery.isLoading ? (
        <LoadingState label="Cargando campos personalizados" />
      ) : definitionsQuery.isError ? (
        <ErrorState
          error={definitionsQuery.error}
          fallback="No se pudieron cargar los campos personalizados."
        />
      ) : filteredDefinitions.length === 0 ? (
        <EmptyState
          title="No hay campos personalizados"
          action={
            <button
              className="button button--primary"
              type="button"
              disabled={!canEdit}
              onClick={() => dialog.open({ mode: 'create' })}
            >
              <Plus size={17} aria-hidden="true" />
              Crear campo
            </button>
          }
        >
          Crea el primer campo para una entidad del sistema.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="data-table custom-fields-table">
            <thead>
              <tr>
                <th>Campo</th>
                <th>Entidad</th>
                <th>Tipo</th>
                <th>Estado</th>
                <th>Orden</th>
                <th>Actualizado</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {filteredDefinitions.map((definition) => (
                <tr key={definition.id}>
                  <td>
                    <strong>{definition.label}</strong>
                    <small>{definition.key}</small>
                    {definition.options?.length ? (
                      <small>{definition.options.join(', ')}</small>
                    ) : null}
                  </td>
                  <td>{customFieldEntityLabels[definition.entityType]}</td>
                  <td>
                    <span>{customFieldTypeLabels[definition.fieldType]}</span>
                    <small>
                      {definition.required ? 'Obligatorio' : 'Opcional'}
                    </small>
                  </td>
                  <td>
                    <span
                      className={`status-chip ${
                        definition.active
                          ? 'status-chip--active'
                          : 'status-chip--inactive'
                      }`}
                    >
                      {definition.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>{definition.sortOrder}</td>
                  <td>{formatDateTime(definition.updatedAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="icon-button"
                        type="button"
                        title="Editar campo"
                        aria-label="Editar campo"
                        disabled={!canEdit}
                        onClick={() => {
                          setSuccessMessage(null);
                          saveMutation.reset();
                          dialog.open({ definition, mode: 'edit' });
                        }}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </button>
                      <button
                        className="icon-button"
                        type="button"
                        title={
                          definition.active
                            ? 'Desactivar campo'
                            : 'Activar campo'
                        }
                        aria-label={
                          definition.active
                            ? 'Desactivar campo'
                            : 'Activar campo'
                        }
                        disabled={!canEdit || activeMutation.isPending}
                        onClick={() => {
                          setSuccessMessage(null);
                          activeMutation.reset();
                          activeMutation.mutate(definition);
                        }}
                      >
                        {activeMutation.isPending ? (
                          <Loader2
                            className="spin"
                            size={17}
                            aria-hidden="true"
                          />
                        ) : (
                          <Power size={17} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialogState ? (
        <ResourceDialog
          title={
            dialogState.mode === 'edit'
              ? 'Editar campo personalizado'
              : 'Crear campo personalizado'
          }
          subtitle="Definicion reutilizable por entidad."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <DefinitionForm
            canEdit={canEdit}
            error={saveMutation.error}
            initialDefinition={
              dialogState.mode === 'edit' ? dialogState.definition : undefined
            }
            entityLabels={customFieldEntityLabels}
            isSaving={saveMutation.isPending}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}
    </section>
  );
}

export function CustomFieldValuesSummary({
  error,
  isLoading,
  response,
}: {
  error: unknown;
  isLoading: boolean;
  response?: CustomFieldValuesResponse;
}) {
  if (isLoading) {
    return <span className="custom-field-empty">Cargando campos...</span>;
  }

  if (error) {
    return (
      <span className="custom-field-empty custom-field-empty--error">
        Campos no disponibles
      </span>
    );
  }

  if (!response || response.values.length === 0) {
    return <span className="custom-field-empty">Sin campos activos</span>;
  }

  const filledValues = response.values.filter((item) => item.value !== null);

  if (filledValues.length === 0) {
    return <span className="custom-field-empty">Sin valores</span>;
  }

  return (
    <div className="custom-field-summary-list">
      {filledValues.slice(0, 3).map((item) => (
        <span className="custom-field-pill" key={item.definition.id}>
          <strong>{item.definition.label}</strong>
          {formatCustomFieldValue(item)}
        </span>
      ))}
      {filledValues.length > 3 ? (
        <span className="custom-field-pill custom-field-pill--more">
          +{filledValues.length - 3}
        </span>
      ) : null}
    </div>
  );
}

export function CustomFieldValuesEditor({
  entityId,
  entityType,
  onCancel,
  onSaved,
  token,
}: {
  entityId: string;
  entityType: CustomFieldEntityType;
  onCancel: () => void;
  onSaved: () => void;
  token?: string;
}) {
  const queryClient = useQueryClient();
  const compatibleEntityTypes = getCustomFieldCompatibleEntityTypes(entityType);
  const valuesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getCompatibleCustomFieldValues(token!, entityType, entityId),
    queryKey: ['custom-field-values', entityType, entityId, 'compatible'],
  });

  const form = useForm<CustomValuesFormValues>({
    defaultValues: getCustomValuesDefaults(valuesQuery.data),
  });
  const {
    formState,
    handleSubmit,
    register,
    reset,
    setError,
  } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  const saveMutation = useMutation({
    mutationFn: (values: Record<string, CustomFieldStoredValue | null>) =>
      setCompatibleCustomFieldValues(
        token!,
        entityType,
        entityId,
        valuesQuery.data?.values ?? [],
        values,
      ),
    onSuccess: async () => {
      await Promise.all(
        compatibleEntityTypes.map((compatibleEntityType) =>
          queryClient.invalidateQueries({
            queryKey: ['custom-field-values', compatibleEntityType, entityId],
          }),
        ),
      );
      await queryClient.invalidateQueries({
        queryKey: ['custom-field-values', entityType, entityId, 'compatible'],
      });
      onSaved();
    },
  });

  useRedirectOnUnauthorized(valuesQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);

  useEffect(() => {
    reset(getCustomValuesDefaults(valuesQuery.data));
  }, [reset, valuesQuery.data]);

  function submit(values: CustomValuesFormValues) {
    if (!valuesQuery.data) {
      return;
    }

    const normalizedValues = buildCustomValuesInput(
      valuesQuery.data.values,
      values,
      setError,
    );

    if (!normalizedValues) {
      return;
    }

    saveMutation.mutate(normalizedValues);
  }

  if (valuesQuery.isLoading) {
    return <LoadingState label="Cargando campos personalizados" />;
  }

  if (valuesQuery.isError || !valuesQuery.data) {
    return (
      <ErrorState
        error={valuesQuery.error}
        fallback="No se pudieron cargar los campos personalizados."
      />
    );
  }

  if (valuesQuery.data.values.length === 0) {
    return (
      <EmptyState title="Sin campos activos">
        No hay campos personalizados activos para esta entidad.
      </EmptyState>
    );
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="custom-values-grid">
        {valuesQuery.data.values.map((item) => (
          <CustomValueField
            error={formState.errors[item.definition.id]?.message}
            item={item}
            key={item.definition.id}
            registration={register(item.definition.id)}
          />
        ))}
      </div>

      {saveMutation.error ? (
        <FormAlert
          error={saveMutation.error}
          fallback="No se pudieron guardar los valores personalizados."
        />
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
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <SlidersHorizontal size={17} aria-hidden="true" />
          )}
          Guardar
        </button>
      </div>
    </form>
  );
}

function DefinitionForm({
  canEdit,
  entityLabels,
  error,
  initialDefinition,
  isSaving,
  onCancel,
  onSubmit,
}: {
  canEdit: boolean;
  entityLabels: Record<CustomFieldEntityType, string>;
  error: unknown;
  initialDefinition?: CustomFieldDefinition;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: CustomFieldDefinitionInput) => void;
}) {
  const form = useForm<DefinitionFormValues>({
    defaultValues: getDefinitionDefaults(initialDefinition),
    resolver: zodResolver(definitionSchema),
  });
  const { formState, handleSubmit, register, reset, watch } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);
  const fieldType = watch('fieldType');

  useEffect(() => {
    reset(getDefinitionDefaults(initialDefinition));
  }, [initialDefinition, reset]);

  function submit(values: DefinitionFormValues) {
    onSubmit({
      active: values.active,
      entityType: values.entityType,
      fieldType: values.fieldType,
      key: values.key.trim(),
      label: values.label.trim(),
      options:
        values.fieldType === 'SELECT' ? parseOptions(values.optionsText) : null,
      required: values.required,
      sortOrder: values.sortOrder.trim() ? Number(values.sortOrder) : 0,
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="custom-field-entity">Entidad</label>
          <select
            id="custom-field-entity"
            disabled={!canEdit}
            {...register('entityType')}
          >
            {editableCustomFieldEntityOptions.map((entityType) => (
              <option key={entityType} value={entityType}>
                {getDefinitionEntityOptionLabel(entityLabels, entityType)}
              </option>
            ))}
          </select>
          {formState.errors.entityType ? (
            <p className="field-error">
              {formState.errors.entityType.message}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="custom-field-type">Tipo</label>
          <select
            id="custom-field-type"
            disabled={!canEdit}
            {...register('fieldType')}
          >
            {customFieldTypeOptions.map((fieldTypeOption) => (
              <option key={fieldTypeOption} value={fieldTypeOption}>
                {customFieldTypeLabels[fieldTypeOption]}
              </option>
            ))}
          </select>
          {formState.errors.fieldType ? (
            <p className="field-error">{formState.errors.fieldType.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="custom-field-label">Label</label>
          <input
            id="custom-field-label"
            disabled={!canEdit}
            {...register('label')}
          />
          {formState.errors.label ? (
            <p className="field-error">{formState.errors.label.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="custom-field-key">Clave</label>
          <input
            id="custom-field-key"
            disabled={!canEdit}
            placeholder="microchip_number"
            {...register('key')}
          />
          {formState.errors.key ? (
            <p className="field-error">{formState.errors.key.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--three">
        <div className="field">
          <label htmlFor="custom-field-order">Orden</label>
          <input
            id="custom-field-order"
            disabled={!canEdit}
            inputMode="numeric"
            type="number"
            {...register('sortOrder')}
          />
          {formState.errors.sortOrder ? (
            <p className="field-error">{formState.errors.sortOrder.message}</p>
          ) : null}
        </div>

        <InlineToggle
          disabled={!canEdit}
          label="Obligatorio"
          registration={register('required')}
        />
        <InlineToggle
          disabled={!canEdit}
          label="Activo"
          registration={register('active')}
        />
      </div>

      {fieldType === 'SELECT' ? (
        <div className="field">
          <label htmlFor="custom-field-options">Opciones</label>
          <textarea
            id="custom-field-options"
            disabled={!canEdit}
            placeholder={'Alta\nMedia\nBaja'}
            rows={5}
            {...register('optionsText')}
          />
          {formState.errors.optionsText ? (
            <p className="field-error">
              {formState.errors.optionsText.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <FormAlert
          error={error}
          fallback="No se pudo guardar el campo personalizado."
        />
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
          disabled={
            !canEdit ||
            isSaving ||
            Boolean(initialDefinition && !formState.isDirty)
          }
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

function CustomValueField({
  error,
  item,
  registration,
}: {
  error?: string;
  item: CustomFieldValueItem;
  registration: UseFormRegisterReturn;
}) {
  const definition = item.definition;
  const inputId = `custom-value-${definition.id}`;

  return (
    <div className="field custom-value-field">
      <label htmlFor={inputId}>
        {definition.label}
        {definition.required ? <span>Obligatorio</span> : null}
      </label>
      {renderCustomValueInput(inputId, item, registration)}
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function renderCustomValueInput(
  inputId: string,
  item: CustomFieldValueItem,
  registration: UseFormRegisterReturn,
) {
  const definition = item.definition;

  if (definition.fieldType === 'NUMBER') {
    return (
      <input id={inputId} inputMode="decimal" step="any" type="number" {...registration} />
    );
  }

  if (definition.fieldType === 'BOOLEAN') {
    return (
      <select id={inputId} {...registration}>
        <option value="">
          {definition.required ? 'Seleccionar' : 'No informado'}
        </option>
        <option value="true">Si</option>
        <option value="false">No</option>
      </select>
    );
  }

  if (definition.fieldType === 'DATE') {
    return <input id={inputId} type="date" {...registration} />;
  }

  if (definition.fieldType === 'SELECT') {
    return (
      <select id={inputId} {...registration}>
        <option value="">
          {definition.required ? 'Seleccionar' : 'No informado'}
        </option>
        {definition.options?.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  return <input id={inputId} {...registration} />;
}

function InlineToggle({
  disabled,
  label,
  registration,
}: {
  disabled: boolean;
  label: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <label className="toggle-field toggle-field--inline">
      <input type="checkbox" disabled={disabled} {...registration} />
      <span aria-hidden="true" />
      <strong>{label}</strong>
    </label>
  );
}

function filterDefinitions(
  definitions: CustomFieldDefinition[],
  entityFilter: DefinitionEntityFilter,
  statusFilter: DefinitionStatusFilter,
) {
  return definitions.filter((definition) => {
    const matchesEntity =
      entityFilter === 'ALL' ||
      getCustomFieldCompatibleEntityTypes(entityFilter).includes(
        definition.entityType,
      );
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && definition.active) ||
      (statusFilter === 'INACTIVE' && !definition.active);

    return matchesEntity && matchesStatus;
  });
}

function buildCustomFieldEntityLabels(
  labels: BusinessSettings['labels'],
): Record<CustomFieldEntityType, string> {
  return {
    APPOINTMENT: labels.appointment,
    BOOKING: labels.appointment,
    CLINICAL_RECORD: labels.clinicalRecord,
    CUSTOMER: labels.tutor,
    PET: labels.pet,
    REMINDER: labels.reminder,
    SERVICE: labels.service,
    SUBJECT: labels.pet,
    SUBJECT_RECORD: labels.clinicalRecord,
    TUTOR: labels.tutor,
  };
}

function getDefinitionDefaults(
  definition?: CustomFieldDefinition,
): DefinitionFormValues {
  return {
    active: definition?.active ?? true,
    entityType: definition?.entityType ?? 'SUBJECT',
    fieldType: definition?.fieldType ?? 'TEXT',
    key: definition?.key ?? '',
    label: definition?.label ?? '',
    optionsText: definition?.options?.join('\n') ?? '',
    required: definition?.required ?? false,
    sortOrder: String(definition?.sortOrder ?? 0),
  };
}

function parseOptions(value: string) {
  return value
    .split(/\r?\n/)
    .map((option) => option.trim())
    .filter(Boolean);
}

function getCustomValuesDefaults(
  response?: CustomFieldValuesResponse,
): CustomValuesFormValues {
  return Object.fromEntries(
    response?.values.map((item) => [
      item.definition.id,
      customFieldValueToFormValue(item),
    ]) ?? [],
  );
}

function customFieldValueToFormValue(item: CustomFieldValueItem) {
  if (item.value === null) {
    return '';
  }

  if (item.definition.fieldType === 'BOOLEAN') {
    return item.value === true ? 'true' : 'false';
  }

  return String(item.value);
}

function buildCustomValuesInput(
  items: CustomFieldValueItem[],
  values: CustomValuesFormValues,
  setError: UseFormSetError<CustomValuesFormValues>,
) {
  let hasError = false;
  const nextValues: Record<string, CustomFieldStoredValue | null> = {};

  for (const item of items) {
    const definition = item.definition;
    const rawValue = values[definition.id] ?? '';

    if (definition.required && rawValue.trim() === '') {
      setError(definition.id, {
        message: 'Campo obligatorio.',
        type: 'manual',
      });
      hasError = true;
      continue;
    }

    const normalizedValue = normalizeCustomFieldFormValue(
      item,
      rawValue,
      setError,
    );

    if (normalizedValue === undefined) {
      hasError = true;
      continue;
    }

    nextValues[definition.id] = normalizedValue;
  }

  if (hasError) {
    return null;
  }

  return nextValues;
}

function normalizeCustomFieldFormValue(
  item: CustomFieldValueItem,
  rawValue: string,
  setError: UseFormSetError<CustomValuesFormValues>,
): CustomFieldStoredValue | null | undefined {
  const definition = item.definition;
  const value = rawValue.trim();

  if (value === '') {
    return null;
  }

  if (definition.fieldType === 'NUMBER') {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      setError(definition.id, {
        message: 'Ingresa un numero valido.',
        type: 'manual',
      });
      return undefined;
    }

    return numberValue;
  }

  if (definition.fieldType === 'BOOLEAN') {
    return value === 'true';
  }

  return value;
}

export function getCustomFieldCompatibleEntityTypes(
  entityType: CustomFieldEntityType,
): CustomFieldEntityType[] {
  const liteCoreEntityType = legacyToLiteCoreCustomFieldEntityType[entityType];

  if (liteCoreEntityType) {
    return [liteCoreEntityType, entityType];
  }

  const legacyEntityType = liteCoreToLegacyCustomFieldEntityType[entityType];

  if (legacyEntityType) {
    return [entityType, legacyEntityType];
  }

  return [entityType];
}

export async function getCompatibleCustomFieldValues(
  token: string,
  entityType: CustomFieldEntityType,
  entityId: string,
) {
  const entityTypes = getCustomFieldCompatibleEntityTypes(entityType);
  const responses = await Promise.all(
    entityTypes.map((compatibleEntityType) =>
      getCustomFieldValues(token, compatibleEntityType, entityId),
    ),
  );

  return {
    entityId,
    entityType,
    values: responses.flatMap((response) => response.values),
  } satisfies CustomFieldValuesResponse;
}

async function setCompatibleCustomFieldValues(
  token: string,
  entityType: CustomFieldEntityType,
  entityId: string,
  items: CustomFieldValueItem[],
  valuesByDefinitionId: Record<string, CustomFieldStoredValue | null>,
) {
  const itemsByEntityType = new Map<CustomFieldEntityType, CustomFieldValueItem[]>();

  for (const item of items) {
    const group = itemsByEntityType.get(item.definition.entityType) ?? [];
    group.push(item);
    itemsByEntityType.set(item.definition.entityType, group);
  }

  const responses = await Promise.all(
    getCustomFieldCompatibleEntityTypes(entityType).map(
      async (compatibleEntityType) => {
        const compatibleItems = itemsByEntityType.get(compatibleEntityType) ?? [];

        if (compatibleItems.length === 0) {
          return null;
        }

        const values = Object.fromEntries(
          compatibleItems.map((item) => [
            item.definition.key,
            valuesByDefinitionId[item.definition.id] ?? null,
          ]),
        );

        return setCustomFieldValues(token, compatibleEntityType, entityId, {
          values,
        });
      },
    ),
  );

  return {
    entityId,
    entityType,
    values: responses.flatMap((response) => response?.values ?? []),
  } satisfies CustomFieldValuesResponse;
}

function getDefinitionEntityOptionLabel(
  entityLabels: Record<CustomFieldEntityType, string>,
  entityType: CustomFieldEntityType,
) {
  return legacyCustomFieldEntityTypes.includes(
    entityType as (typeof legacyCustomFieldEntityTypes)[number],
  )
    ? `${entityLabels[entityType]} (legacy)`
    : entityLabels[entityType];
}

function formatCustomFieldValue(item: CustomFieldValueItem) {
  const value = item.value;

  if (value === null) {
    return 'No informado';
  }

  if (item.definition.fieldType === 'BOOLEAN') {
    return value ? 'Si' : 'No';
  }

  if (item.definition.fieldType === 'DATE' && typeof value === 'string') {
    return formatDateOnly(value);
  }

  return String(value);
}

function formatDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return value;
  }

  return `${match[3]}-${match[2]}-${match[1]}`;
}
