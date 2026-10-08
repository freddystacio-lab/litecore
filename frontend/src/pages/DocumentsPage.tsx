import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  FileImage,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  deactivateDocumentTemplate,
  generateDocument,
  getGeneratedDocumentFileBlob,
  listClinicalRecords,
  listDocumentTemplates,
  listGeneratedDocuments,
  listPets,
  updateDocumentTemplate,
  uploadDocumentTemplateBackground,
  type DocumentTemplate,
  type GeneratePrescriptionInput,
  type GeneratedDocument,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  formatDateTime,
  getApiErrorMessage,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const prescriptionItemSchema = z.object({
  dosage: z.string().trim().max(160, 'Maximo 160 caracteres.'),
  duration: z.string().trim().max(160, 'Maximo 160 caracteres.'),
  frequency: z.string().trim().max(160, 'Maximo 160 caracteres.'),
  instructions: z.string().trim().max(500, 'Maximo 500 caracteres.'),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa un medicamento o indicacion.')
    .max(160, 'Maximo 160 caracteres.'),
});

const prescriptionSchema = z.object({
  clinicalRecordId: z.string(),
  issuedDate: z.string().min(1, 'Selecciona una fecha.'),
  items: z
    .array(prescriptionItemSchema)
    .min(1, 'Agrega al menos un medicamento o indicacion.')
    .max(30, 'Maximo 30 items.'),
  observations: z.string().trim().max(2000, 'Maximo 2000 caracteres.'),
  petId: z.string().min(1, 'Selecciona una mascota.'),
  templateId: z.string().min(1, 'Selecciona una plantilla activa.'),
});

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;

export function DocumentsPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const isAdmin = auth.session?.user.role === 'ADMIN';
  const [searchParams] = useSearchParams();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const form = useForm<PrescriptionFormValues>({
    defaultValues: {
      clinicalRecordId: '',
      issuedDate: new Date().toISOString().slice(0, 10),
      items: [
        {
          dosage: '',
          duration: '',
          frequency: '',
          instructions: '',
          name: '',
        },
      ],
      observations: '',
      petId: searchParams.get('petId') ?? '',
      templateId: '',
    },
    resolver: zodResolver(prescriptionSchema),
  });
  const items = useFieldArray({ control: form.control, name: 'items' });
  const selectedPetId = useWatch({ control: form.control, name: 'petId' });
  useUnsavedChanges(form.formState.isDirty);

  const templatesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () =>
      listDocumentTemplates(
        token!,
        isAdmin ? undefined : { active: true, type: 'PRESCRIPTION' },
      ),
    queryKey: ['document-templates', isAdmin ? 'all' : 'active'],
  });
  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'documents-lookup'],
  });
  const clinicalRecordsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listClinicalRecords(token!),
    queryKey: ['clinical-records', 'documents-lookup'],
  });
  const documentsQuery = useQuery({
    enabled: Boolean(token && selectedPetId),
    queryFn: () => listGeneratedDocuments(token!, 'SUBJECT', selectedPetId),
    queryKey: ['generated-documents', 'SUBJECT', selectedPetId],
  });

  const generateMutation = useMutation({
    mutationFn: (input: GeneratePrescriptionInput) =>
      generateDocument(token!, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['generated-documents', 'SUBJECT', selectedPetId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['activity', 'SUBJECT', selectedPetId],
        }),
      ]);
    },
  });
  const templateStateMutation = useMutation({
    mutationFn: ({
      action,
      template,
    }: {
      action: 'deactivate' | 'toggle';
      template: DocumentTemplate;
    }) =>
      action === 'deactivate'
        ? deactivateDocumentTemplate(token!, template.id)
        : updateDocumentTemplate(token!, template.id, {
            active: !template.active,
          }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['document-templates'] });
    },
  });
  const backgroundMutation = useMutation({
    mutationFn: ({
      file,
      templateId,
    }: {
      file: File;
      templateId: string;
    }) => uploadDocumentTemplateBackground(token!, templateId, file),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['document-templates'] });
    },
  });

  useRedirectOnUnauthorized(templatesQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(clinicalRecordsQuery.error);
  useRedirectOnUnauthorized(documentsQuery.error);
  useRedirectOnUnauthorized(generateMutation.error);
  useRedirectOnUnauthorized(templateStateMutation.error);
  useRedirectOnUnauthorized(backgroundMutation.error);

  const templates = templatesQuery.data ?? [];
  const activePrescriptionTemplates = templates.filter(
    (template) => template.active && template.type === 'PRESCRIPTION',
  );
  const pets = petsQuery.data ?? [];
  const clinicalRecords = (clinicalRecordsQuery.data ?? []).filter(
    (record) => record.petId === selectedPetId,
  );
  const generatedDocuments = documentsQuery.data ?? [];

  useEffect(() => {
    const currentTemplate = form.getValues('templateId');

    if (
      !activePrescriptionTemplates.some(
        (template) => template.id === currentTemplate,
      )
    ) {
      form.setValue('templateId', activePrescriptionTemplates[0]?.id ?? '');
    }
  }, [activePrescriptionTemplates, form]);

  useEffect(() => {
    const currentPet = form.getValues('petId');

    if (!pets.some((pet) => pet.id === currentPet)) {
      form.setValue('petId', pets[0]?.id ?? '');
    }
  }, [form, pets]);

  useEffect(() => {
    const selectedRecord = form.getValues('clinicalRecordId');

    if (
      selectedRecord &&
      !clinicalRecords.some((record) => record.id === selectedRecord)
    ) {
      form.setValue('clinicalRecordId', '');
    }
  }, [clinicalRecords, form]);

  function submit(values: PrescriptionFormValues) {
    const input: GeneratePrescriptionInput = {
      entityId: values.petId,
      entityType: 'SUBJECT',
      issuedAt: new Date(`${values.issuedDate}T12:00:00`).toISOString(),
      prescription: {
        items: values.items.map((item) => ({
          dosage: toNullableString(item.dosage),
          duration: toNullableString(item.duration),
          frequency: toNullableString(item.frequency),
          instructions: toNullableString(item.instructions),
          name: item.name.trim(),
        })),
        observations: toNullableString(values.observations),
      },
      templateId: values.templateId,
    };

    if (values.clinicalRecordId) {
      input.relatedEntityId = values.clinicalRecordId;
      input.relatedEntityType = 'SUBJECT_RECORD';
    }

    generateMutation.mutate(input);
  }

  async function downloadDocument(document: GeneratedDocument) {
    setDownloadError(null);
    setDownloadingId(document.id);

    try {
      const blob = await getGeneratedDocumentFileBlob(token!, document.id);
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = url;
      anchor.download = document.attachment.fileName;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setDownloadError(error);
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="resource-page documents-page">
      <section className="page-heading">
        <div>
          <p>Documentos reusables</p>
          <h1>Recetas PDF</h1>
        </div>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => {
            void templatesQuery.refetch();
            void documentsQuery.refetch();
          }}
        >
          <RefreshCw size={17} aria-hidden="true" />
          Refrescar
        </button>
      </section>

      <div className="documents-workspace">
        <section className="resource-panel document-compose-panel">
          <div className="resource-toolbar">
            <div className="toolbar-summary">
              <strong>Nueva receta</strong>
              <span>Datos estructurados, sin HTML libre</span>
            </div>
          </div>

          {petsQuery.isLoading || templatesQuery.isLoading ? (
            <LoadingState label="Cargando datos para la receta" />
          ) : petsQuery.isError || templatesQuery.isError ? (
            <ErrorState
              error={petsQuery.error ?? templatesQuery.error}
              fallback="No se pudieron cargar los datos para generar la receta."
            />
          ) : (
            <form
              className="resource-form document-form"
              onSubmit={form.handleSubmit(submit)}
            >
              <div className="form-grid form-grid--two">
                <div className="field">
                  <label htmlFor="document-pet">Mascota</label>
                  <select id="document-pet" {...form.register('petId')}>
                    <option value="">Seleccionar mascota</option>
                    {pets.map((pet) => (
                      <option key={pet.id} value={pet.id}>
                        {pet.name} - {pet.species}
                      </option>
                    ))}
                  </select>
                  {form.formState.errors.petId ? (
                    <p className="field-error">
                      {form.formState.errors.petId.message}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="document-template">Plantilla</label>
                  <select
                    id="document-template"
                    {...form.register('templateId')}
                  >
                    <option value="">Seleccionar plantilla activa</option>
                    {activePrescriptionTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                  {form.formState.errors.templateId ? (
                    <p className="field-error">
                      {form.formState.errors.templateId.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="form-grid form-grid--two">
                <div className="field">
                  <label htmlFor="document-date">Fecha</label>
                  <input
                    id="document-date"
                    type="date"
                    {...form.register('issuedDate')}
                  />
                </div>
                <div className="field">
                  <label htmlFor="document-clinical-record">
                    Ficha clinica opcional
                  </label>
                  <select
                    id="document-clinical-record"
                    {...form.register('clinicalRecordId')}
                  >
                    <option value="">Sin ficha asociada</option>
                    {clinicalRecords.map((record) => (
                      <option key={record.id} value={record.id}>
                        {record.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="document-items-heading">
                <div>
                  <strong>Medicamentos o indicaciones</strong>
                  <span>{items.fields.length} item(s)</span>
                </div>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() =>
                    items.append({
                      dosage: '',
                      duration: '',
                      frequency: '',
                      instructions: '',
                      name: '',
                    })
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Agregar
                </button>
              </div>

              <div className="document-items">
                {items.fields.map((item, index) => (
                  <div className="document-item" key={item.id}>
                    <div className="document-item__header">
                      <strong>Item {index + 1}</strong>
                      <button
                        className="icon-button icon-button--danger"
                        type="button"
                        aria-label={`Eliminar item ${index + 1}`}
                        title="Eliminar item"
                        disabled={items.fields.length === 1}
                        onClick={() => items.remove(index)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="field">
                      <label htmlFor={`document-item-name-${index}`}>
                        Nombre o indicacion
                      </label>
                      <input
                        id={`document-item-name-${index}`}
                        {...form.register(`items.${index}.name`)}
                      />
                      {form.formState.errors.items?.[index]?.name ? (
                        <p className="field-error">
                          {form.formState.errors.items[index]?.name?.message}
                        </p>
                      ) : null}
                    </div>
                    <div className="form-grid form-grid--three">
                      <div className="field">
                        <label htmlFor={`document-item-dosage-${index}`}>
                          Dosis
                        </label>
                        <input
                          id={`document-item-dosage-${index}`}
                          {...form.register(`items.${index}.dosage`)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`document-item-frequency-${index}`}>
                          Frecuencia
                        </label>
                        <input
                          id={`document-item-frequency-${index}`}
                          {...form.register(`items.${index}.frequency`)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`document-item-duration-${index}`}>
                          Duracion
                        </label>
                        <input
                          id={`document-item-duration-${index}`}
                          {...form.register(`items.${index}.duration`)}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor={`document-item-instructions-${index}`}>
                        Instrucciones
                      </label>
                      <textarea
                        id={`document-item-instructions-${index}`}
                        rows={2}
                        {...form.register(`items.${index}.instructions`)}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="field">
                <label htmlFor="document-observations">Observaciones</label>
                <textarea
                  id="document-observations"
                  rows={4}
                  {...form.register('observations')}
                />
              </div>

              {generateMutation.error ? (
                <FormAlert
                  error={generateMutation.error}
                  fallback="No se pudo generar la receta PDF."
                />
              ) : null}

              <div className="form-actions">
                <button
                  className="button button--primary"
                  type="submit"
                  disabled={
                    generateMutation.isPending ||
                    pets.length === 0 ||
                    activePrescriptionTemplates.length === 0
                  }
                >
                  {generateMutation.isPending ? (
                    <Loader2 className="spin" size={17} aria-hidden="true" />
                  ) : (
                    <FileText size={17} aria-hidden="true" />
                  )}
                  Generar receta PDF
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="resource-panel">
          <div className="resource-toolbar">
            <div className="toolbar-summary">
              <strong>{generatedDocuments.length}</strong>
              <span>recetas generadas para la mascota seleccionada</span>
            </div>
          </div>

          {documentsQuery.isLoading ? (
            <LoadingState label="Cargando recetas generadas" />
          ) : documentsQuery.isError ? (
            <ErrorState
              error={documentsQuery.error}
              fallback="No se pudieron cargar las recetas generadas."
            />
          ) : generatedDocuments.length === 0 ? (
            <EmptyState title="Todavia no hay recetas generadas">
              Genera la primera receta para conservar su snapshot y PDF.
            </EmptyState>
          ) : (
            <div className="document-list">
              {generatedDocuments.map((document) => (
                <article className="document-list-item" key={document.id}>
                  <span className="document-list-item__icon">
                    <FileText size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{document.templateName}</strong>
                    <span>
                      {document.createdBy.name} -{' '}
                      {formatDateTime(document.createdAt)}
                    </span>
                    <small>{formatBytes(document.attachment.sizeBytes)}</small>
                  </div>
                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={downloadingId === document.id}
                    onClick={() => void downloadDocument(document)}
                  >
                    {downloadingId === document.id ? (
                      <Loader2 className="spin" size={16} aria-hidden="true" />
                    ) : (
                      <Download size={16} aria-hidden="true" />
                    )}
                    Descargar
                  </button>
                </article>
              ))}
            </div>
          )}

          {downloadError ? (
            <div className="form-alert" role="alert">
              {getApiErrorMessage(
                downloadError,
                'No se pudo descargar la receta PDF.',
              )}
            </div>
          ) : null}
        </section>
      </div>

      {isAdmin ? (
        <section className="resource-panel document-template-panel">
          <div className="resource-toolbar">
            <div className="toolbar-summary">
              <strong>{templates.length}</strong>
              <span>plantillas administrables</span>
            </div>
          </div>
          <div className="template-grid">
            {templates.map((template) => (
              <article className="template-card" key={template.id}>
                <div className="template-card__header">
                  <span className="document-list-item__icon">
                    <FileText size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{template.name}</strong>
                    <span>{template.type}</span>
                  </div>
                  <span
                    className={`status-chip ${
                      template.active
                        ? 'status-chip--active'
                        : 'status-chip--inactive'
                    }`}
                  >
                    {template.active ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p>{template.description ?? 'Sin descripcion.'}</p>
                <small>
                  {template.definition.sections.length} secciones permitidas
                </small>
                <div className="template-card__actions">
                  <label className="button button--secondary">
                    <FileImage size={16} aria-hidden="true" />
                    Fondo JPEG/PNG
                    <input
                      accept="image/jpeg,image/png"
                      type="file"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.currentTarget.value = '';

                        if (file) {
                          backgroundMutation.mutate({
                            file,
                            templateId: template.id,
                          });
                        }
                      }}
                    />
                  </label>
                  <button
                    className="button button--secondary"
                    type="button"
                    disabled={templateStateMutation.isPending}
                    onClick={() =>
                      templateStateMutation.mutate({
                        action: 'toggle',
                        template,
                      })
                    }
                  >
                    {template.active ? 'Desactivar' : 'Activar'}
                  </button>
                  {template.active ? (
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      aria-label="Eliminacion logica de plantilla"
                      title="Eliminacion logica de plantilla"
                      onClick={() =>
                        templateStateMutation.mutate({
                          action: 'deactivate',
                          template,
                        })
                      }
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          {templateStateMutation.error || backgroundMutation.error ? (
            <FormAlert
              error={templateStateMutation.error ?? backgroundMutation.error}
              fallback="No se pudo actualizar la plantilla."
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function formatBytes(sizeBytes: number) {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  return `${(sizeBytes / 1024).toFixed(1)} KB`;
}
