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
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  listPets,
  subjectRecordsApi,
  type AuthUser,
  type CustomFieldValuesResponse,
  type Pet,
  type SubjectRecord,
  type SubjectRecordLegacyInput,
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
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';
import {
  CustomFieldValuesEditor,
  CustomFieldValuesSummary,
  getCompatibleCustomFieldValues,
} from './custom-fields-ui';

const clinicalRecordSchema = z.object({
  diagnosis: z.string().trim().max(3000, 'Maximo 3000 caracteres.'),
  notes: z
    .string()
    .trim()
    .min(1, 'Ingresa las notas clinicas.')
    .max(5000, 'Maximo 5000 caracteres.'),
  petId: z.string().min(1, 'Selecciona una mascota.'),
  title: z
    .string()
    .trim()
    .min(1, 'Ingresa el titulo.')
    .max(120, 'Maximo 120 caracteres.'),
  treatment: z.string().trim().max(3000, 'Maximo 3000 caracteres.'),
});

type ClinicalRecordFormValues = z.infer<typeof clinicalRecordSchema>;

type ClinicalRecordDialogState =
  | {
      mode: 'create';
    }
  | {
      clinicalRecord: SubjectRecord;
      mode: 'edit';
    };

export function ClinicalRecordsPage() {
  const auth = useAuth();
  const { labels, plurals } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const dialog = useDialogPresence<ClinicalRecordDialogState>();
  const deleteDialog = useDialogPresence<SubjectRecord>();
  const customValuesDialog = useDialogPresence<SubjectRecord>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const customValuesTarget = customValuesDialog.value;

  const clinicalRecordsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => subjectRecordsApi.list(token!),
    queryKey: ['clinical-records'],
  });

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'lookup'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: SubjectRecordLegacyInput) => {
      if (dialogState?.mode === 'edit') {
        return subjectRecordsApi.update(
          token!,
          dialogState.clinicalRecord.id,
          input,
        );
      }

      return subjectRecordsApi.create(token!, input);
    },
    onSuccess: async () => {
      dialog.close();
      await queryClient.invalidateQueries({ queryKey: ['clinical-records'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (clinicalRecord: SubjectRecord) =>
      subjectRecordsApi.delete(token!, clinicalRecord.id),
    onSuccess: async () => {
      deleteDialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['clinical-records'] }),
        queryClient.invalidateQueries({
          queryKey: ['custom-field-values', 'CLINICAL_RECORD'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['custom-field-values', 'SUBJECT_RECORD'],
        }),
      ]);
    },
  });

  useRedirectOnUnauthorized(clinicalRecordsQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);

  const clinicalRecords = clinicalRecordsQuery.data ?? [];
  const pets = petsQuery.data ?? [];
  const petsById = useMemo(() => buildPetsById(pets), [pets]);
  const customFieldValueQueries = useQueries({
    queries: clinicalRecords.map((clinicalRecord) => ({
      enabled: Boolean(token),
      queryFn: () =>
        getCompatibleCustomFieldValues(
          token!,
          'SUBJECT_RECORD',
          clinicalRecord.id,
        ),
      queryKey: [
        'custom-field-values',
        'SUBJECT_RECORD',
        clinicalRecord.id,
        'compatible',
      ],
    })),
  });
  const customValuesByClinicalRecordId = useMemo(
    () => buildCustomValuesByClinicalRecordId(customFieldValueQueries),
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
          <p>Informacion sensible</p>
          <h1>{plurals.clinicalRecord}</h1>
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
          Crear {lowerLabel(labels.clinicalRecord)}
        </button>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{clinicalRecords.length}</strong>
            <span>{lowerLabel(plurals.clinicalRecord)} registradas</span>
          </div>
          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void clinicalRecordsQuery.refetch();
              void petsQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'SUBJECT_RECORD'],
              });
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </div>

        {clinicalRecordsQuery.isLoading ? (
          <LoadingState
            label={`Cargando ${lowerLabel(plurals.clinicalRecord)}`}
          />
        ) : clinicalRecordsQuery.isError ? (
          <ErrorState
            error={clinicalRecordsQuery.error}
            fallback={`No se pudieron cargar las ${lowerLabel(plurals.clinicalRecord)}.`}
          />
        ) : clinicalRecords.length === 0 ? (
          <EmptyState
            title={`Todavia no hay ${lowerLabel(plurals.clinicalRecord)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.clinicalRecord)}
              </button>
            }
          >
            Crea la primera ficha vinculada a una mascota existente.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ficha</th>
                  <th>{labels.pet}</th>
                  <th>Contenido clinico</th>
                  <th>Autor y fechas</th>
                  <th>Personalizados</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {clinicalRecords.map((clinicalRecord, index) => {
                  const customValuesQuery = customFieldValueQueries[index];

                  return (
                    <tr key={clinicalRecord.id}>
                      <td>
                        <strong>{clinicalRecord.title}</strong>
                        <small>Registro clinico protegido</small>
                      </td>
                      <td>{getPetName(petsById, clinicalRecord.petId)}</td>
                      <td>
                        <span>Notas protegidas</span>
                        <small>
                          {clinicalRecord.diagnosis
                            ? 'Diagnostico registrado'
                            : 'Sin diagnostico'}
                          {' - '}
                          {clinicalRecord.treatment
                            ? 'Tratamiento registrado'
                            : 'Sin tratamiento'}
                        </small>
                      </td>
                      <td>
                        <span>
                          {getAuthorName(
                            clinicalRecord.createdById,
                            auth.session?.user,
                          )}
                        </span>
                        <small>Creada {formatDateTime(clinicalRecord.createdAt)}</small>
                        <small>
                          Actualizada {formatDateTime(clinicalRecord.updatedAt)}
                        </small>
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
                          response={customValuesByClinicalRecordId.get(
                            clinicalRecord.id,
                          )}
                        />
                      </td>
                      <td>
                        <div className="row-actions">
                          <ActivityTimeline
                            entityId={clinicalRecord.id}
                            entityLabel={labels.clinicalRecord}
                            entityType="SUBJECT_RECORD"
                            labels={labels}
                            subject={clinicalRecord.title}
                          />
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar campos personalizados"
                            aria-label="Editar campos personalizados"
                            onClick={() =>
                              customValuesDialog.open(clinicalRecord)
                            }
                          >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={`Editar ${lowerLabel(labels.clinicalRecord)}`}
                            aria-label={`Editar ${lowerLabel(labels.clinicalRecord)}`}
                            onClick={() => {
                              saveMutation.reset();
                              dialog.open({
                                clinicalRecord,
                                mode: 'edit',
                              });
                            }}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--danger"
                            type="button"
                            title={`Eliminar ${lowerLabel(labels.clinicalRecord)}`}
                            aria-label={`Eliminar ${lowerLabel(labels.clinicalRecord)}`}
                            onClick={() => {
                              deleteMutation.reset();
                              deleteDialog.open(clinicalRecord);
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
              ? `Editar ${lowerLabel(labels.clinicalRecord)}`
              : `Crear ${lowerLabel(labels.clinicalRecord)}`
          }
          subtitle="La ficha contiene informacion clinica sensible."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <ClinicalRecordForm
            error={saveMutation.error}
            initialClinicalRecord={
              dialogState.mode === 'edit'
                ? dialogState.clinicalRecord
                : undefined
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
          title={`Eliminar ${lowerLabel(labels.clinicalRecord)}`}
          subtitle="Esta accion elimina informacion clinica sensible."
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
            Vas a eliminar <strong>{deleteTarget.title}</strong>. El contenido
            clinico no se mostrara en auditoria, pero el borrado es fisico en
            este MVP.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
              fallback={`No se pudo eliminar la ${lowerLabel(labels.clinicalRecord)}.`}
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
            entityType="SUBJECT_RECORD"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function ClinicalRecordForm({
  error,
  initialClinicalRecord,
  isSaving,
  labels,
  onCancel,
  onSubmit,
  pets,
}: {
  error: unknown;
  initialClinicalRecord?: SubjectRecord;
  isSaving: boolean;
  labels: {
    clinicalRecord: string;
    pet: string;
  };
  onCancel: () => void;
  onSubmit: (input: SubjectRecordLegacyInput) => void;
  pets: Pet[];
}) {
  const form = useForm<ClinicalRecordFormValues>({
    defaultValues: getClinicalRecordFormDefaults(initialClinicalRecord, pets),
    resolver: zodResolver(clinicalRecordSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset(getClinicalRecordFormDefaults(initialClinicalRecord, pets));
  }, [initialClinicalRecord, pets, reset]);

  function submit(values: ClinicalRecordFormValues) {
    onSubmit({
      diagnosis: toNullableString(values.diagnosis),
      notes: values.notes,
      petId: values.petId,
      title: values.title,
      treatment: toNullableString(values.treatment),
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      <div className="sensitive-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>
          Notas, diagnostico y tratamiento se muestran solo dentro de este
          formulario y no deben copiarse a logs ni auditoria.
        </span>
      </div>

      {pets.length === 0 ? (
        <div className="form-alert" role="alert">
          Necesitas crear una {lowerLabel(labels.pet)} antes de registrar una{' '}
          {lowerLabel(labels.clinicalRecord)}.
        </div>
      ) : null}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="clinical-record-title">Titulo</label>
          <input id="clinical-record-title" {...register('title')} />
          {formState.errors.title ? (
            <p className="field-error">{formState.errors.title.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="clinical-record-pet">{labels.pet}</label>
          <select id="clinical-record-pet" {...register('petId')}>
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
      </div>

      <div className="field">
        <label htmlFor="clinical-record-notes">Notas clinicas</label>
        <textarea id="clinical-record-notes" rows={6} {...register('notes')} />
        {formState.errors.notes ? (
          <p className="field-error">{formState.errors.notes.message}</p>
        ) : null}
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="clinical-record-diagnosis">Diagnostico</label>
          <textarea
            id="clinical-record-diagnosis"
            rows={5}
            {...register('diagnosis')}
          />
          {formState.errors.diagnosis ? (
            <p className="field-error">{formState.errors.diagnosis.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="clinical-record-treatment">Tratamiento</label>
          <textarea
            id="clinical-record-treatment"
            rows={5}
            {...register('treatment')}
          />
          {formState.errors.treatment ? (
            <p className="field-error">{formState.errors.treatment.message}</p>
          ) : null}
        </div>
      </div>

      {error ? (
        <FormAlert
          error={error}
          fallback="No se pudo guardar la ficha clinica."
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

function getClinicalRecordFormDefaults(
  clinicalRecord: SubjectRecord | undefined,
  pets: Pet[],
): ClinicalRecordFormValues {
  return {
    diagnosis: clinicalRecord?.diagnosis ?? '',
    notes: clinicalRecord?.notes ?? '',
    petId: clinicalRecord?.petId ?? pets[0]?.id ?? '',
    title: clinicalRecord?.title ?? '',
    treatment: clinicalRecord?.treatment ?? '',
  };
}

function buildPetsById(pets: Pet[]) {
  return new Map(pets.map((pet) => [pet.id, pet]));
}

function getPetName(petsById: Map<string, Pet>, petId: string) {
  return petsById.get(petId)?.name ?? petId;
}

function getAuthorName(createdById: string | null, user?: AuthUser) {
  if (!createdById) {
    return 'Autor no informado';
  }

  if (user?.id === createdById) {
    return user.name;
  }

  return `Usuario ${createdById.slice(0, 8)}`;
}

function buildCustomValuesByClinicalRecordId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByClinicalRecordId = new Map<
    string,
    CustomFieldValuesResponse
  >();

  for (const query of queries) {
    if (query.data) {
      valuesByClinicalRecordId.set(query.data.entityId, query.data);
    }
  }

  return valuesByClinicalRecordId;
}
