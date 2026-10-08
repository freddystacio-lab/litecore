import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  FileText,
  Image as ImageIcon,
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
import { Link } from 'react-router-dom';
import { z } from 'zod';
import {
  listTutors,
  subjectsApi,
  type Attachment,
  type CustomFieldValuesResponse,
  type PetSex,
  type Subject,
  type SubjectLegacyInput,
  type Tutor,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { ActivityTimeline } from '../components/ActivityTimeline';
import {
  AttachmentGallery,
  AttachmentImage,
} from '../components/AttachmentGallery';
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
  dateInputToIso,
  formatDate,
  formatDateTime,
  optionalText,
  toDateInputValue,
  toNullableNumber,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';
import {
  CustomFieldValuesEditor,
  CustomFieldValuesSummary,
  getCompatibleCustomFieldValues,
} from './custom-fields-ui';

const petSexLabels: Record<PetSex, string> = {
  FEMALE: 'Hembra',
  MALE: 'Macho',
  UNKNOWN: 'Sin informar',
};

const petSchema = z.object({
  birthDate: z.string(),
  breed: z.string().trim().max(80, 'Maximo 80 caracteres.'),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre.')
    .max(80, 'Maximo 80 caracteres.'),
  notes: z.string().trim().max(1000, 'Maximo 1000 caracteres.'),
  sex: z.enum(['UNKNOWN', 'FEMALE', 'MALE']),
  species: z
    .string()
    .trim()
    .min(1, 'Ingresa la especie.')
    .max(80, 'Maximo 80 caracteres.'),
  tutorId: z.string().min(1, 'Selecciona un tutor.'),
  weightKg: z
    .string()
    .trim()
    .refine((value) => value === '' || Number.isFinite(Number(value)), {
      message: 'Ingresa un peso valido.',
    })
    .refine(
      (value) => value === '' || (Number(value) >= 0 && Number(value) <= 500),
      {
        message: 'El peso debe estar entre 0 y 500 kg.',
      },
    ),
});

type PetFormValues = z.infer<typeof petSchema>;

type PetDialogState =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      pet: Subject;
    };

export function PetsPage() {
  const auth = useAuth();
  const { labels, plurals } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const dialog = useDialogPresence<PetDialogState>();
  const deleteDialog = useDialogPresence<Subject>();
  const customValuesDialog = useDialogPresence<Subject>();
  const dialogState = dialog.value;
  const deleteTarget = deleteDialog.value;
  const customValuesTarget = customValuesDialog.value;

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => subjectsApi.list(token!, search),
    queryKey: ['pets', search],
  });

  const tutorsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listTutors(token!),
    queryKey: ['tutors', 'lookup'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: SubjectLegacyInput) => {
      if (dialogState?.mode === 'edit') {
        return subjectsApi.update(token!, dialogState.pet.id, input);
      }

      return subjectsApi.create(token!, input);
    },
    onSuccess: async () => {
      dialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['pets'] }),
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
      ]);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (pet: Subject) => subjectsApi.delete(token!, pet.id),
    onSuccess: async () => {
      deleteDialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['pets'] }),
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
      ]);
    },
  });

  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(deleteMutation.error);

  const pets = petsQuery.data ?? [];
  const tutors = tutorsQuery.data ?? [];
  const customFieldValueQueries = useQueries({
    queries: pets.map((pet) => ({
      enabled: Boolean(token),
      queryFn: () => getCompatibleCustomFieldValues(token!, 'SUBJECT', pet.id),
      queryKey: ['custom-field-values', 'SUBJECT', pet.id, 'compatible'],
    })),
  });
  const tutorsById = useMemo(() => buildTutorsById(tutors), [tutors]);
  const customValuesByPetId = useMemo(
    () => buildCustomValuesByPetId(customFieldValueQueries),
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
          <p>Pacientes</p>
          <h1>{plurals.pet}</h1>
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
          Crear {lowerLabel(labels.pet)}
        </button>
      </section>

      <section className="resource-panel">
        <form className="resource-toolbar" onSubmit={handleSearchSubmit}>
          <div className="toolbar-summary">
            <strong>{pets.length}</strong>
            <span>
              {search
                ? 'resultados'
                : `${lowerLabel(plurals.pet)} registrados`}
            </span>
          </div>
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Buscar mascotas</span>
            <input
              placeholder="Buscar por nombre"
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
              void petsQuery.refetch();
              void tutorsQuery.refetch();
              void queryClient.invalidateQueries({
                queryKey: ['custom-field-values', 'SUBJECT'],
              });
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            Refrescar
          </button>
        </form>

        {petsQuery.isLoading ? (
          <LoadingState label="Cargando mascotas" />
        ) : petsQuery.isError ? (
          <ErrorState
            error={petsQuery.error}
            fallback="No se pudieron cargar las mascotas."
          />
        ) : pets.length === 0 ? (
          <EmptyState
            title={search ? 'Sin resultados' : `Todavia no hay ${lowerLabel(plurals.pet)}`}
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear {lowerLabel(labels.pet)}
              </button>
            }
          >
            {search
              ? 'Ajusta la busqueda o limpia el filtro para ver todas las mascotas.'
              : `Crea ${articleFor(labels.pet)} ${lowerLabel(labels.pet)} y vincula el registro a ${articleFor(labels.tutor)} ${lowerLabel(labels.tutor)} existente.`}
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{labels.pet}</th>
                  <th>{labels.tutor}</th>
                  <th>Detalles</th>
                  <th>Personalizados</th>
                  <th>Actualizado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {pets.map((pet, index) => {
                  const customValuesQuery = customFieldValueQueries[index];

                  return (
                    <tr key={pet.id}>
                      <td>
                        <div className="pet-name-cell">
                          <PetPhotoPreview
                            attachment={pet.primaryPhoto}
                            petName={pet.name}
                            size="small"
                          />
                          <div>
                            <strong>{pet.name}</strong>
                            <small>{pet.species}</small>
                          </div>
                        </div>
                      </td>
                      <td>{getTutorName(tutorsById, pet.tutorId)}</td>
                      <td>
                        <span>{petSexLabels[pet.sex]}</span>
                        <small>
                          {optionalText(pet.breed)} - {formatDate(pet.birthDate)}
                        </small>
                        {pet.weightKg !== null ? (
                          <small>{pet.weightKg} kg</small>
                        ) : null}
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
                          response={customValuesByPetId.get(pet.id)}
                        />
                      </td>
                      <td>{formatDateTime(pet.updatedAt)}</td>
                      <td>
                        <div className="row-actions">
                          <ActivityTimeline
                            entityId={pet.id}
                            entityLabel={labels.pet}
                            entityType="SUBJECT"
                            labels={labels}
                            subject={pet.name}
                          />
                          <Link
                            className="icon-button"
                            to={`/documents?petId=${encodeURIComponent(pet.id)}`}
                            title="Generar receta PDF"
                            aria-label="Generar receta PDF"
                          >
                            <FileText size={17} aria-hidden="true" />
                          </Link>
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar campos personalizados"
                            aria-label="Editar campos personalizados"
                            onClick={() => customValuesDialog.open(pet)}
                          >
                            <SlidersHorizontal size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title="Editar mascota"
                            aria-label="Editar mascota"
                            onClick={() => {
                              saveMutation.reset();
                              dialog.open({ mode: 'edit', pet });
                            }}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button icon-button--danger"
                            type="button"
                            title="Eliminar mascota"
                            aria-label="Eliminar mascota"
                            onClick={() => {
                              deleteMutation.reset();
                              deleteDialog.open(pet);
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
              ? `Editar ${lowerLabel(labels.pet)}`
              : `Crear ${lowerLabel(labels.pet)}`
          }
          subtitle={`Ficha administrativa de ${articleFor(labels.pet)} ${lowerLabel(labels.pet)}.`}
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <PetForm
            error={saveMutation.error}
            initialPet={dialogState.mode === 'edit' ? dialogState.pet : undefined}
            isSaving={saveMutation.isPending}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
            tutors={tutors}
            tutorLabel={labels.tutor}
          />
        </ResourceDialog>
      ) : null}

      {deleteTarget ? (
        <ResourceDialog
          title={`Eliminar ${lowerLabel(labels.pet)}`}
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
            Vas a eliminar a <strong>{deleteTarget.name}</strong>. Si tiene
            citas, fichas clinicas o recordatorios, el backend bloqueara la
            operacion.
          </p>
          {deleteMutation.error ? (
            <FormAlert
              error={deleteMutation.error}
              fallback="No se pudo eliminar la mascota."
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
            entityType="SUBJECT"
            token={token}
            onCancel={customValuesDialog.close}
            onSaved={customValuesDialog.close}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function PetForm({
  error,
  initialPet,
  isSaving,
  onCancel,
  onSubmit,
  tutors,
  tutorLabel,
}: {
  error: unknown;
  initialPet?: Subject;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: SubjectLegacyInput) => void;
  tutors: Tutor[];
  tutorLabel: string;
}) {
  const queryClient = useQueryClient();
  const form = useForm<PetFormValues>({
    defaultValues: getPetFormDefaults(initialPet, tutors),
    resolver: zodResolver(petSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset(getPetFormDefaults(initialPet, tutors));
  }, [initialPet, reset, tutors]);

  function submit(values: PetFormValues) {
    onSubmit({
      birthDate: dateInputToIso(values.birthDate),
      breed: toNullableString(values.breed),
      name: values.name,
      notes: toNullableString(values.notes),
      sex: values.sex,
      species: values.species,
      tutorId: values.tutorId,
      weightKg: toNullableNumber(values.weightKg),
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      {tutors.length === 0 ? (
        <div className="form-alert" role="alert">
          Necesitas crear un {lowerLabel(tutorLabel)} antes de registrar.
        </div>
      ) : null}

      {initialPet ? (
        <AttachmentGallery
          categories={['PHOTO', 'DOCUMENT', 'EXAM', 'OTHER']}
          entityId={initialPet.id}
          entityType="SUBJECT"
          subject={initialPet.name}
          onAttachmentsChanged={() =>
            queryClient.invalidateQueries({ queryKey: ['pets'] })
          }
        />
      ) : null}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="pet-name">Nombre</label>
          <input id="pet-name" {...register('name')} />
          {formState.errors.name ? (
            <p className="field-error">{formState.errors.name.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="pet-species">Especie</label>
          <input id="pet-species" placeholder="Perro, gato..." {...register('species')} />
          {formState.errors.species ? (
            <p className="field-error">{formState.errors.species.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="pet-tutor">{tutorLabel}</label>
          <select id="pet-tutor" {...register('tutorId')}>
            <option value="">Seleccionar tutor</option>
            {tutors.map((tutor) => (
              <option key={tutor.id} value={tutor.id}>
                {tutor.firstName} {tutor.lastName}
              </option>
            ))}
          </select>
          {formState.errors.tutorId ? (
            <p className="field-error">{formState.errors.tutorId.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="pet-sex">Sexo</label>
          <select id="pet-sex" {...register('sex')}>
            {Object.entries(petSexLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid form-grid--three">
        <div className="field">
          <label htmlFor="pet-breed">Raza</label>
          <input id="pet-breed" {...register('breed')} />
          {formState.errors.breed ? (
            <p className="field-error">{formState.errors.breed.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="pet-birth-date">Nacimiento</label>
          <input id="pet-birth-date" type="date" {...register('birthDate')} />
        </div>

        <div className="field">
          <label htmlFor="pet-weight">Peso kg</label>
          <input
            id="pet-weight"
            inputMode="decimal"
            min="0"
            step="0.1"
            type="number"
            {...register('weightKg')}
          />
          {formState.errors.weightKg ? (
            <p className="field-error">{formState.errors.weightKg.message}</p>
          ) : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="pet-notes">Notas</label>
        <textarea id="pet-notes" rows={4} {...register('notes')} />
        {formState.errors.notes ? (
          <p className="field-error">{formState.errors.notes.message}</p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar la mascota." />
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
          disabled={isSaving || tutors.length === 0}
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

function PetPhotoPreview({
  attachment,
  petName,
  size,
}: {
  attachment: Attachment | null;
  petName: string;
  size: 'large' | 'small';
}) {
  return (
    <div className={`pet-photo pet-photo--${size}`}>
      <AttachmentImage
        alt={`Foto principal de ${petName}`}
        attachment={attachment}
        className="pet-photo__image"
        fallback={
          <div className="pet-photo__fallback" aria-hidden="true">
          {attachment ? (
            <Loader2 className="spin" size={size === 'small' ? 18 : 24} />
          ) : size === 'small' ? (
            getPetInitial(petName)
          ) : (
            <ImageIcon size={28} />
          )}
          </div>
        }
      />
    </div>
  );
}

function getPetFormDefaults(
  pet: Subject | undefined,
  tutors: Tutor[],
): PetFormValues {
  return {
    birthDate: toDateInputValue(pet?.birthDate),
    breed: pet?.breed ?? '',
    name: pet?.name ?? '',
    notes: pet?.notes ?? '',
    sex: pet?.sex ?? 'UNKNOWN',
    species: pet?.species ?? '',
    tutorId: pet?.tutorId ?? tutors[0]?.id ?? '',
    weightKg: pet?.weightKg === null || pet?.weightKg === undefined ? '' : String(pet.weightKg),
  };
}

function buildTutorsById(tutors: Tutor[]) {
  return new Map(tutors.map((tutor) => [tutor.id, tutor]));
}

function getTutorName(tutorsById: Map<string, Tutor>, tutorId: string) {
  const tutor = tutorsById.get(tutorId);
  return tutor ? `${tutor.firstName} ${tutor.lastName}` : tutorId;
}

function getPetInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || '?';
}

function articleFor(label: string) {
  const normalizedLabel = lowerLabel(label).trim();
  return normalizedLabel.endsWith('a') ? 'una' : 'un';
}

function buildCustomValuesByPetId(
  queries: Array<{ data?: CustomFieldValuesResponse }>,
) {
  const valuesByPetId = new Map<string, CustomFieldValuesResponse>();

  for (const query of queries) {
    if (query.data) {
      valuesByPetId.set(query.data.entityId, query.data);
    }
  }

  return valuesByPetId;
}
