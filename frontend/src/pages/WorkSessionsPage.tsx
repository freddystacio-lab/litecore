import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  FileClock,
  FileText,
  Loader2,
  PackageCheck,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import {
  addWorkSessionService,
  addWorkSessionProduct,
  cancelWorkSession,
  completeWorkSession,
  createSaleFromWorkSession,
  getWorkSession,
  listAppointments,
  listProducts,
  listProfessionals,
  listPets,
  listServices,
  listTutors,
  listWorkSessions,
  removeWorkSessionService,
  startDirectWorkSession,
  startWorkSessionFromAppointment,
  updateWorkSessionProduct,
  updateWorkSessionService,
  voidWorkSessionProduct,
  type Appointment,
  type BusinessSettings,
  type InternalUser,
  type Pet,
  type Product,
  type ProductUnitOfMeasure,
  type Service,
  type Tutor,
  type WorkSessionDetail,
  type WorkSessionProduct,
  type WorkSessionService,
  type WorkSessionStatus,
  type WorkSessionSummary,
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

const workSessionStatusLabels: Record<WorkSessionStatus, string> = {
  CANCELLED: 'Cancelada',
  COMPLETED: 'Completada',
  IN_PROGRESS: 'En atencion',
};

const productUnitLabels: Record<ProductUnitOfMeasure, string> = {
  BOX: 'Caja',
  DOSE: 'Dosis',
  G: 'Gramo',
  KG: 'Kilo',
  L: 'Litro',
  ML: 'Mililitro',
  OTHER: 'Otra',
  PACKAGE: 'Paquete',
  UNIT: 'Unidad',
};

const directWorkSessionSchema = z.object({
  petId: z.string().min(1, 'Selecciona una mascota.'),
  professionalId: z.string(),
});

const appointmentWorkSessionSchema = z.object({
  appointmentId: z.string().min(1, 'Selecciona una cita.'),
  professionalId: z.string(),
});

const serviceSchema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, 'Ingresa la cantidad.')
    .refine((value) => Number.isFinite(Number(value)), {
      message: 'Ingresa una cantidad valida.',
    })
    .refine((value) => Number(value) > 0, {
      message: 'La cantidad debe ser mayor a cero.',
    })
    .refine((value) => hasAtMostThreeDecimals(value), {
      message: 'Usa hasta tres decimales.',
    }),
  serviceId: z.string().min(1, 'Selecciona un servicio.'),
});

const productUseSchema = z.object({
  productId: z.string().min(1, 'Selecciona un producto.'),
  quantity: z
    .string()
    .trim()
    .min(1, 'Ingresa la cantidad.')
    .refine((value) => Number.isFinite(Number(value)), {
      message: 'Ingresa una cantidad valida.',
    })
    .refine((value) => Number(value) > 0, {
      message: 'La cantidad debe ser mayor a cero.',
    })
    .refine((value) => hasAtMostThreeDecimals(value), {
      message: 'Usa hasta tres decimales.',
    }),
});

const quantitySchema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, 'Ingresa la cantidad.')
    .refine((value) => Number.isFinite(Number(value)), {
      message: 'Ingresa una cantidad valida.',
    })
    .refine((value) => Number(value) > 0, {
      message: 'La cantidad debe ser mayor a cero.',
    })
    .refine((value) => hasAtMostThreeDecimals(value), {
      message: 'Usa hasta tres decimales.',
    }),
});

const completeSchema = z.object({
  diagnosis: z.string().trim().max(3000, 'Maximo 3000 caracteres.'),
  notes: z
    .string()
    .trim()
    .min(1, 'Ingresa las notas clinicas.')
    .max(5000, 'Maximo 5000 caracteres.'),
  treatment: z.string().trim().max(3000, 'Maximo 3000 caracteres.'),
});

const cancelSchema = z.object({
  cancellationReason: z
    .string()
    .trim()
    .min(1, 'Ingresa el motivo de cancelacion.')
    .max(500, 'Maximo 500 caracteres.'),
});

type DirectWorkSessionFormValues = z.infer<typeof directWorkSessionSchema>;
type AppointmentWorkSessionFormValues = z.infer<
  typeof appointmentWorkSessionSchema
>;
type ServiceFormValues = z.infer<typeof serviceSchema>;
type ProductUseFormValues = z.infer<typeof productUseSchema>;
type QuantityFormValues = z.infer<typeof quantitySchema>;
type CompleteFormValues = z.infer<typeof completeSchema>;
type CancelFormValues = z.infer<typeof cancelSchema>;

export function WorkSessionsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { labels, plurals, settingsQuery } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const [statusFilter, setStatusFilter] = useState<WorkSessionStatus | 'ALL'>(
    'IN_PROGRESS',
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const directDialog = useDialogPresence<true>();
  const appointmentDialog = useDialogPresence<true>();
  const completeDialog = useDialogPresence<WorkSessionDetail>();
  const cancelDialog = useDialogPresence<WorkSessionDetail>();
  const editServiceDialog = useDialogPresence<WorkSessionService>();
  const removeServiceDialog = useDialogPresence<WorkSessionService>();
  const editProductDialog = useDialogPresence<WorkSessionProduct>();
  const voidProductDialog = useDialogPresence<WorkSessionProduct>();
  const selectedForCompletion = completeDialog.value;
  const selectedForCancellation = cancelDialog.value;
  const selectedServiceForEdit = editServiceDialog.value;
  const selectedServiceForRemoval = removeServiceDialog.value;
  const selectedProductForEdit = editProductDialog.value;
  const selectedProductForVoid = voidProductDialog.value;

  const workSessionsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () =>
      listWorkSessions(
        token!,
        statusFilter === 'ALL' ? undefined : { status: statusFilter },
      ),
    queryKey: ['work-sessions', statusFilter],
  });

  const selectedWorkSessionQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => getWorkSession(token!, selectedId!),
    queryKey: ['work-session', selectedId],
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

  const servicesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listServices(token!),
    queryKey: ['services', 'lookup'],
  });

  const productsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProducts(token!, { active: true }),
    queryKey: ['products', 'work-session-lookup'],
  });

  const appointmentsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listAppointments(token!),
    queryKey: ['appointments', 'work-session-start'],
  });

  const professionalsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProfessionals(token!),
    queryKey: ['users', 'professionals'],
  });

  const startDirectMutation = useMutation({
    mutationFn: (values: DirectWorkSessionFormValues) =>
      startDirectWorkSession(token!, {
        petId: values.petId,
        professionalId: values.professionalId || undefined,
      }),
    onSuccess: async (workSession) => {
      directDialog.close();
      setStatusFilter('IN_PROGRESS');
      setSelectedId(workSession.id);
      await invalidateWorkSessions(queryClient, workSession.id);
    },
  });

  const startFromAppointmentMutation = useMutation({
    mutationFn: (values: AppointmentWorkSessionFormValues) =>
      startWorkSessionFromAppointment(token!, values.appointmentId, {
        professionalId: values.professionalId || undefined,
      }),
    onSuccess: async (workSession) => {
      appointmentDialog.close();
      setStatusFilter('IN_PROGRESS');
      setSelectedId(workSession.id);
      await Promise.all([
        invalidateWorkSessions(queryClient, workSession.id),
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
      ]);
    },
  });

  const addServiceMutation = useMutation({
    mutationFn: (values: ServiceFormValues) =>
      addWorkSessionService(token!, selectedId!, {
        quantity: Number(values.quantity),
        serviceId: values.serviceId,
      }),
    onSuccess: async () => {
      await invalidateWorkSessions(queryClient, selectedId);
    },
  });

  const updateServiceMutation = useMutation({
    mutationFn: (values: QuantityFormValues) =>
      updateWorkSessionService(token!, selectedId!, selectedServiceForEdit!.serviceId, {
        quantity: Number(values.quantity),
      }),
    onSuccess: async () => {
      editServiceDialog.close();
      await invalidateWorkSessions(queryClient, selectedId);
    },
  });

  const removeServiceMutation = useMutation({
    mutationFn: (service: WorkSessionService) =>
      removeWorkSessionService(token!, selectedId!, service.serviceId),
    onSuccess: async () => {
      removeServiceDialog.close();
      await invalidateWorkSessions(queryClient, selectedId);
    },
  });

  const addProductMutation = useMutation({
    mutationFn: (values: ProductUseFormValues) =>
      addWorkSessionProduct(token!, selectedId!, {
        productId: values.productId,
        quantity: Number(values.quantity),
      }),
    onSuccess: async (workSessionProduct) => {
      await invalidateWorkSessionProducts(
        queryClient,
        selectedId,
        workSessionProduct.productId,
      );
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: (values: QuantityFormValues) =>
      updateWorkSessionProduct(token!, selectedId!, selectedProductForEdit!.id, {
        quantity: Number(values.quantity),
      }),
    onSuccess: async (workSessionProduct) => {
      editProductDialog.close();
      await invalidateWorkSessionProducts(
        queryClient,
        selectedId,
        workSessionProduct.productId,
      );
    },
  });

  const voidProductMutation = useMutation({
    mutationFn: (product: WorkSessionProduct) =>
      voidWorkSessionProduct(token!, selectedId!, product.id),
    onSuccess: async (workSessionProduct) => {
      voidProductDialog.close();
      await invalidateWorkSessionProducts(
        queryClient,
        selectedId,
        workSessionProduct.productId,
      );
    },
  });

  const completeMutation = useMutation({
    mutationFn: (values: CompleteFormValues) =>
      completeWorkSession(token!, selectedForCompletion!.id, {
        diagnosis: toNullableString(values.diagnosis),
        notes: values.notes.trim(),
        treatment: toNullableString(values.treatment),
      }),
    onSuccess: async (workSession) => {
      completeDialog.close();
      setStatusFilter('ALL');
      setSelectedId(workSession.id);
      await Promise.all([
        invalidateWorkSessions(queryClient, workSession.id),
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
        queryClient.invalidateQueries({ queryKey: ['clinical-records'] }),
      ]);
    },
  });

  const createSaleMutation = useMutation({
    mutationFn: (workSession: WorkSessionDetail) =>
      createSaleFromWorkSession(token!, workSession.id),
    onSuccess: async (sale, workSession) => {
      setSelectedId(workSession.id);
      await Promise.all([
        invalidateWorkSessions(queryClient, workSession.id),
        queryClient.invalidateQueries({ queryKey: ['sales'] }),
        queryClient.invalidateQueries({ queryKey: ['sale', sale.id] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['inventory-summary'] }),
      ]);
      navigate('/sales');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (values: CancelFormValues) =>
      cancelWorkSession(token!, selectedForCancellation!.id, {
        cancellationReason: values.cancellationReason.trim(),
      }),
    onSuccess: async (workSession) => {
      cancelDialog.close();
      setStatusFilter('ALL');
      setSelectedId(workSession.id);
      await invalidateWorkSessions(queryClient, workSession.id);
    },
  });

  useRedirectOnUnauthorized(workSessionsQuery.error);
  useRedirectOnUnauthorized(selectedWorkSessionQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(servicesQuery.error);
  useRedirectOnUnauthorized(productsQuery.error);
  useRedirectOnUnauthorized(appointmentsQuery.error);
  useRedirectOnUnauthorized(professionalsQuery.error);
  useRedirectOnUnauthorized(startDirectMutation.error);
  useRedirectOnUnauthorized(startFromAppointmentMutation.error);
  useRedirectOnUnauthorized(addServiceMutation.error);
  useRedirectOnUnauthorized(updateServiceMutation.error);
  useRedirectOnUnauthorized(removeServiceMutation.error);
  useRedirectOnUnauthorized(addProductMutation.error);
  useRedirectOnUnauthorized(updateProductMutation.error);
  useRedirectOnUnauthorized(voidProductMutation.error);
  useRedirectOnUnauthorized(completeMutation.error);
  useRedirectOnUnauthorized(cancelMutation.error);
  useRedirectOnUnauthorized(createSaleMutation.error);

  const workSessions = workSessionsQuery.data ?? [];
  const selectedWorkSession = selectedWorkSessionQuery.data;
  const pets = petsQuery.data ?? [];
  const tutors = tutorsQuery.data ?? [];
  const services = servicesQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const professionals = professionalsQuery.data ?? [];
  const petsById = useMemo(() => new Map(pets.map((pet) => [pet.id, pet])), [pets]);
  const tutorsById = useMemo(
    () => new Map(tutors.map((tutor) => [tutor.id, tutor])),
    [tutors],
  );
  const workSessionAppointmentIds = useMemo(
    () =>
      new Set(
        workSessions
          .map((workSession) => workSession.appointmentId)
          .filter((appointmentId): appointmentId is string => Boolean(appointmentId)),
      ),
    [workSessions],
  );
  const eligibleAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          (appointment.status === 'SCHEDULED' ||
            appointment.status === 'CONFIRMED') &&
          !workSessionAppointmentIds.has(appointment.id),
      ),
    [appointments, workSessionAppointmentIds],
  );
  const currencyCode =
    settingsQuery.data?.localization.currencyCode ?? 'CLP';
  const canManageSelected =
    selectedWorkSession?.status === 'IN_PROGRESS' &&
    (auth.session?.user.role === 'ADMIN' ||
      selectedWorkSession.professional.id === auth.session?.user.id);
  const activeServiceIds = new Set(
    selectedWorkSession?.services.map((service) => service.serviceId) ?? [],
  );
  const availableServices = services.filter(
    (service) => service.active && !activeServiceIds.has(service.id),
  );
  const isRefreshing =
    workSessionsQuery.isFetching ||
    selectedWorkSessionQuery.isFetching ||
    petsQuery.isFetching ||
    tutorsQuery.isFetching ||
    servicesQuery.isFetching ||
    productsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    professionalsQuery.isFetching;

  useEffect(() => {
    if (!selectedId && workSessions.length > 0) {
      setSelectedId(workSessions[0].id);
    }
  }, [selectedId, workSessions]);

  useEffect(() => {
    if (
      selectedId &&
      !workSessionsQuery.isFetching &&
      workSessions.length > 0 &&
      !workSessions.some((workSession) => workSession.id === selectedId)
    ) {
      setSelectedId(workSessions[0].id);
    }
  }, [selectedId, workSessions, workSessionsQuery.isFetching]);

  return (
    <div className="resource-page work-sessions-page">
      <section className="page-heading">
        <div>
          <p>Trabajo diario</p>
          <h1>Atenciones</h1>
        </div>
        <div className="page-heading__actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              startFromAppointmentMutation.reset();
              appointmentDialog.open(true);
            }}
          >
            <CalendarClock size={17} aria-hidden="true" />
            Desde cita
          </button>
          <button
            className="button button--primary"
            type="button"
            onClick={() => {
              startDirectMutation.reset();
              directDialog.open(true);
            }}
          >
            <Plus size={17} aria-hidden="true" />
            Iniciar atencion
          </button>
        </div>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{workSessions.length}</strong>
            <span>atenciones visibles</span>
          </div>

          <label className="toolbar-select">
            Estado
            <select
              value={statusFilter}
              onChange={(event) => {
                setSelectedId(null);
                setStatusFilter(event.target.value as WorkSessionStatus | 'ALL');
              }}
            >
              <option value="ALL">Todos</option>
              {Object.entries(workSessionStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void workSessionsQuery.refetch();
              if (selectedId) {
                void selectedWorkSessionQuery.refetch();
              }
              void petsQuery.refetch();
              void tutorsQuery.refetch();
              void servicesQuery.refetch();
              void productsQuery.refetch();
              void appointmentsQuery.refetch();
              void professionalsQuery.refetch();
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

        {workSessionsQuery.isLoading ? (
          <LoadingState label="Cargando atenciones" />
        ) : workSessionsQuery.isError ? (
          <ErrorState
            error={workSessionsQuery.error}
            fallback="No se pudieron cargar las atenciones."
          />
        ) : workSessions.length === 0 ? (
          <EmptyState
            title="Todavia no hay atenciones"
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => directDialog.open(true)}
              >
                <Plus size={17} aria-hidden="true" />
                Iniciar atencion
              </button>
            }
          >
            Crea una atencion directa o inicia una desde una cita agendada.
          </EmptyState>
        ) : (
          <div className="work-session-workspace">
            <WorkSessionList
              selectedId={selectedId}
              workSessions={workSessions}
              onSelect={setSelectedId}
            />

            <div className="work-session-detail-panel">
              {selectedWorkSessionQuery.isLoading ? (
                <LoadingState label="Cargando detalle" />
              ) : selectedWorkSessionQuery.isError ? (
                <ErrorState
                  error={selectedWorkSessionQuery.error}
                  fallback="No se pudo cargar el detalle de la atencion."
                  onRetry={() => void selectedWorkSessionQuery.refetch()}
                />
              ) : selectedWorkSession ? (
                <WorkSessionDetailView
                  canManage={canManageSelected}
                  currencyCode={currencyCode}
                  detail={selectedWorkSession}
                  isAddingProduct={addProductMutation.isPending}
                  isAddingService={addServiceMutation.isPending}
                  isCreatingSale={createSaleMutation.isPending}
                  labels={labels}
                  productError={addProductMutation.error}
                  products={products}
                  createSaleError={createSaleMutation.error}
                  services={availableServices}
                  serviceError={addServiceMutation.error}
                  onAddProduct={(values) => addProductMutation.mutate(values)}
                  onAddService={(values) => addServiceMutation.mutate(values)}
                  onCancel={() => {
                    cancelMutation.reset();
                    cancelDialog.open(selectedWorkSession);
                  }}
                  onComplete={() => {
                    completeMutation.reset();
                    completeDialog.open(selectedWorkSession);
                  }}
                  onCreateSale={() => createSaleMutation.mutate(selectedWorkSession)}
                  onEditService={(service) => {
                    updateServiceMutation.reset();
                    editServiceDialog.open(service);
                  }}
                  onEditProduct={(product) => {
                    updateProductMutation.reset();
                    editProductDialog.open(product);
                  }}
                  onOpenClinicalRecord={() => navigate('/clinical-records')}
                  onRemoveService={(service) => {
                    removeServiceMutation.reset();
                    removeServiceDialog.open(service);
                  }}
                  onVoidProduct={(product) => {
                    voidProductMutation.reset();
                    voidProductDialog.open(product);
                  }}
                />
              ) : (
                <EmptyState title="Selecciona una atencion">
                  El detalle operativo aparecera aqui.
                </EmptyState>
              )}
            </div>
          </div>
        )}
      </section>

      {directDialog.value ? (
        <ResourceDialog
          title="Iniciar atencion directa"
          subtitle="La mascota define automaticamente el tutor responsable."
          isClosing={directDialog.isClosing}
          onClose={directDialog.close}
        >
          <DirectWorkSessionForm
            error={startDirectMutation.error}
            isSaving={startDirectMutation.isPending}
            labels={labels}
            onCancel={directDialog.close}
            onSubmit={(values) => startDirectMutation.mutate(values)}
            pets={pets}
            professionals={professionals}
            tutorsById={tutorsById}
          />
        </ResourceDialog>
      ) : null}

      {appointmentDialog.value ? (
        <ResourceDialog
          title="Iniciar atencion desde cita"
          subtitle="Solo se muestran citas agendadas o confirmadas sin atencion."
          isClosing={appointmentDialog.isClosing}
          onClose={appointmentDialog.close}
        >
          <AppointmentWorkSessionForm
            appointments={eligibleAppointments}
            error={startFromAppointmentMutation.error}
            isSaving={startFromAppointmentMutation.isPending}
            labels={labels}
            onCancel={appointmentDialog.close}
            onSubmit={(values) => startFromAppointmentMutation.mutate(values)}
            petsById={petsById}
            professionals={professionals}
            tutorsById={tutorsById}
          />
        </ResourceDialog>
      ) : null}

      {selectedForCompletion ? (
        <ResourceDialog
          title="Completar atencion"
          subtitle="Esta accion quedara registrada y bloqueara la edicion posterior."
          isClosing={completeDialog.isClosing}
          onClose={completeDialog.close}
        >
          <CompleteWorkSessionForm
            error={completeMutation.error}
            isSaving={completeMutation.isPending}
            onCancel={completeDialog.close}
            onSubmit={(values) => completeMutation.mutate(values)}
          />
        </ResourceDialog>
      ) : null}

      {selectedForCancellation ? (
        <ResourceDialog
          title="Cancelar atencion"
          subtitle="Esta accion quedara registrada y no podra revertirse desde la UI."
          isClosing={cancelDialog.isClosing}
          onClose={cancelDialog.close}
        >
          <CancelWorkSessionForm
            error={cancelMutation.error}
            isSaving={cancelMutation.isPending}
            onCancel={cancelDialog.close}
            onSubmit={(values) => cancelMutation.mutate(values)}
          />
        </ResourceDialog>
      ) : null}

      {selectedServiceForEdit ? (
        <ResourceDialog
          title="Editar cantidad"
          subtitle={selectedServiceForEdit.serviceNameSnapshot}
          isClosing={editServiceDialog.isClosing}
          onClose={editServiceDialog.close}
        >
          <QuantityForm
            error={updateServiceMutation.error}
            initialQuantity={selectedServiceForEdit.quantity}
            isSaving={updateServiceMutation.isPending}
            onCancel={editServiceDialog.close}
            onSubmit={(values) => updateServiceMutation.mutate(values)}
          />
        </ResourceDialog>
      ) : null}

      {selectedServiceForRemoval ? (
        <ResourceDialog
          title="Eliminar servicio realizado"
          subtitle="Confirma antes de quitarlo de la atencion."
          isClosing={removeServiceDialog.isClosing}
          onClose={removeServiceDialog.close}
          footer={
            <>
              <button
                className="button button--secondary"
                type="button"
                onClick={removeServiceDialog.close}
              >
                Cancelar
              </button>
              <button
                className="button button--danger"
                type="button"
                disabled={removeServiceMutation.isPending}
                onClick={() =>
                  removeServiceMutation.mutate(selectedServiceForRemoval)
                }
              >
                {removeServiceMutation.isPending ? (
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
            Vas a quitar{' '}
            <strong>{selectedServiceForRemoval.serviceNameSnapshot}</strong> de
            esta atencion. El catalogo de servicios no se modifica.
          </p>
          {removeServiceMutation.error ? (
            <FormAlert
              error={removeServiceMutation.error}
              fallback="No se pudo eliminar el servicio realizado."
            />
          ) : null}
        </ResourceDialog>
      ) : null}

      {selectedProductForEdit ? (
        <ResourceDialog
          title="Corregir producto usado"
          subtitle="Si controla stock, se creara un movimiento por la diferencia."
          isClosing={editProductDialog.isClosing}
          onClose={editProductDialog.close}
        >
          <QuantityForm
            error={updateProductMutation.error}
            helper={`Cantidad actual: ${formatQuantity(selectedProductForEdit.quantity)} ${productUnitLabels[selectedProductForEdit.productUnitOfMeasureSnapshot]}.`}
            initialQuantity={selectedProductForEdit.quantity}
            isSaving={updateProductMutation.isPending}
            onCancel={editProductDialog.close}
            onSubmit={(values) => updateProductMutation.mutate(values)}
          />
        </ResourceDialog>
      ) : null}

      {selectedProductForVoid ? (
        <ResourceDialog
          title="Anular producto usado"
          subtitle="Confirma antes de anular esta linea historica."
          isClosing={voidProductDialog.isClosing}
          onClose={voidProductDialog.close}
          footer={
            <>
              <button
                className="button button--secondary"
                type="button"
                onClick={voidProductDialog.close}
              >
                Cancelar
              </button>
              <button
                className="button button--danger"
                type="button"
                disabled={voidProductMutation.isPending}
                onClick={() => voidProductMutation.mutate(selectedProductForVoid)}
              >
                {voidProductMutation.isPending ? (
                  <Loader2 className="spin" size={17} aria-hidden="true" />
                ) : (
                  <Trash2 size={17} aria-hidden="true" />
                )}
                Anular producto
              </button>
            </>
          }
        >
          <div className="resource-form">
            <div className="sensitive-note">
              <PackageCheck size={18} aria-hidden="true" />
              <span>
                Si ya movio stock, el backend creara una reversa de inventario.
              </span>
            </div>
            <p className="modal-copy">
              Vas a anular{' '}
              <strong>{selectedProductForVoid.productNameSnapshot}</strong> por{' '}
              {formatQuantity(selectedProductForVoid.quantity)}{' '}
              {productUnitLabels[selectedProductForVoid.productUnitOfMeasureSnapshot]}.
            </p>
            {voidProductMutation.error ? (
              <FormAlert
                error={voidProductMutation.error}
                fallback="No se pudo anular el producto usado."
              />
            ) : null}
          </div>
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function WorkSessionList({
  selectedId,
  workSessions,
  onSelect,
}: {
  selectedId: string | null;
  workSessions: WorkSessionSummary[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="work-session-list" aria-label="Listado de atenciones">
      {workSessions.map((workSession) => (
        <button
          className={`work-session-list-item ${
            selectedId === workSession.id ? 'work-session-list-item--active' : ''
          }`}
          type="button"
          key={workSession.id}
          onClick={() => onSelect(workSession.id)}
        >
          <span
            className={`status-chip status-chip--${workSession.status.toLowerCase()}`}
          >
            {workSessionStatusLabels[workSession.status]}
          </span>
          <strong>{workSession.petNameSnapshot}</strong>
          <small>
            {workSession.appointmentId ? 'Desde cita' : 'Directa'} ·{' '}
            {formatDateTime(workSession.startedAt)}
          </small>
          <small>
            {workSession.tutorNameSnapshot} · {workSession.professionalNameSnapshot}
          </small>
        </button>
      ))}
    </div>
  );
}

function WorkSessionDetailView({
  canManage,
  currencyCode,
  detail,
  createSaleError,
  isAddingProduct,
  isAddingService,
  isCreatingSale,
  labels,
  productError,
  products,
  services,
  serviceError,
  onAddProduct,
  onAddService,
  onCancel,
  onComplete,
  onCreateSale,
  onEditProduct,
  onEditService,
  onOpenClinicalRecord,
  onRemoveService,
  onVoidProduct,
}: {
  canManage: boolean;
  currencyCode: string;
  detail: WorkSessionDetail;
  createSaleError: unknown;
  isAddingProduct: boolean;
  isAddingService: boolean;
  isCreatingSale: boolean;
  labels: BusinessSettings['labels'];
  productError: unknown;
  products: Product[];
  services: Service[];
  serviceError: unknown;
  onAddProduct: (values: ProductUseFormValues) => void;
  onAddService: (values: ServiceFormValues) => void;
  onCancel: () => void;
  onComplete: () => void;
  onCreateSale: () => void;
  onEditProduct: (product: WorkSessionProduct) => void;
  onEditService: (service: WorkSessionService) => void;
  onOpenClinicalRecord: () => void;
  onRemoveService: (service: WorkSessionService) => void;
  onVoidProduct: (product: WorkSessionProduct) => void;
}) {
  const isTerminal = detail.status !== 'IN_PROGRESS';
  const canCreateSale = detail.status === 'COMPLETED';

  return (
    <article className="work-session-detail">
      <header className="work-session-detail__header">
        <div>
          <span
            className={`status-chip status-chip--${detail.status.toLowerCase()}`}
          >
            {workSessionStatusLabels[detail.status]}
          </span>
          <h2>{detail.pet.name}</h2>
          <p>
            {detail.appointment ? 'Atencion iniciada desde cita' : 'Atencion directa'}
          </p>
        </div>

        <div className="work-session-detail__actions">
          <ActivityTimeline
            entityId={detail.id}
            entityLabel="atencion"
            entityType="WORK_SESSION"
            labels={labels}
            subject={`${detail.pet.name} · ${formatDateTime(detail.startedAt)}`}
            triggerVariant="button"
          />
          {canManage ? (
            <>
              <button
                className="button button--primary"
                type="button"
                onClick={onComplete}
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                Completar atencion
              </button>
              <button className="button button--danger" type="button" onClick={onCancel}>
                <Ban size={17} aria-hidden="true" />
                Cancelar atencion
              </button>
            </>
          ) : null}
          {canCreateSale ? (
            <button
              className="button button--primary"
              type="button"
              disabled={isCreatingSale}
              onClick={onCreateSale}
            >
              {isCreatingSale ? (
                <Loader2 className="spin" size={17} aria-hidden="true" />
              ) : (
                <ShoppingCart size={17} aria-hidden="true" />
              )}
              Crear venta
            </button>
          ) : null}
        </div>
      </header>

      {createSaleError ? (
        <FormAlert error={createSaleError} fallback="No se pudo crear la venta." />
      ) : null}

      <section className="work-session-meta-grid" aria-label="Datos de la atencion">
        <InfoTile label={labels.pet} value={`${detail.pet.name} · ${detail.pet.species}`} />
        <InfoTile
          label={labels.tutor}
          value={`${detail.tutor.firstName} ${detail.tutor.lastName}`}
          helper={detail.tutor.phone}
        />
        <InfoTile label="Profesional" value={detail.professional.name} />
        <InfoTile label="Inicio" value={formatDateTime(detail.startedAt)} />
        <InfoTile
          label="Cierre"
          value={detail.closedAt ? formatDateTime(detail.closedAt) : 'En curso'}
        />
        <InfoTile
          label="Origen"
          value={detail.appointment ? 'Desde cita' : 'Directa'}
          helper={
            detail.appointment
              ? `${formatDateTime(detail.appointment.startAt)} · ${detail.appointment.status}`
              : undefined
          }
        />
      </section>

      {detail.clinicalRecordId ? (
        <section className="work-session-linked-record">
          <div>
            <FileText size={18} aria-hidden="true" />
            <div>
              <strong>Ficha clinica asociada</strong>
              <span>{detail.clinicalRecordId}</span>
            </div>
          </div>
          <button className="button button--secondary" type="button" onClick={onOpenClinicalRecord}>
            Ver fichas clinicas
          </button>
        </section>
      ) : null}

      {detail.status === 'CANCELLED' && detail.cancellationReason ? (
        <section className="work-session-note">
          <strong>Motivo de cancelacion</strong>
          <p>{detail.cancellationReason}</p>
          <span>
            Cancelada por {optionalText(detail.cancelledByNameSnapshot)}.
          </span>
        </section>
      ) : null}

      <section className="work-session-section">
        <div className="work-session-section__heading">
          <div>
            <h3>Productos usados</h3>
            <span>{detail.products.length} registrados en esta atencion</span>
          </div>
        </div>

        {detail.products.length ? (
          <div className="work-session-services">
            {detail.products.map((product) => {
              const isVoided = Boolean(product.voidedAt);
              return (
                <div
                  className={`work-session-service-row work-session-product-row ${
                    isVoided ? 'work-session-product-row--voided' : ''
                  }`}
                  key={product.id}
                >
                  <div>
                    <strong>{product.productNameSnapshot}</strong>
                    <small>{formatProductCode(product)}</small>
                    <small>Agregado {formatDateTime(product.createdAt)}</small>
                    {product.lastCorrectedAt ? (
                      <small>
                        Corregido {formatDateTime(product.lastCorrectedAt)}
                      </small>
                    ) : null}
                  </div>
                  <div>
                    <span>Cantidad</span>
                    <strong>
                      {formatQuantity(product.quantity)}{' '}
                      {productUnitLabels[product.productUnitOfMeasureSnapshot]}
                    </strong>
                  </div>
                  <div>
                    <span>Precio snapshot</span>
                    <strong>
                      {formatPrice(product.unitPriceCentsSnapshot, currencyCode)}
                    </strong>
                  </div>
                  <div>
                    <span>Estado / movimiento</span>
                    <strong>{isVoided ? 'Anulado' : 'Activo'}</strong>
                    <small>
                      {product.inventoryMovementId
                        ? `Mov. ${product.inventoryMovementId}`
                        : 'Sin movimiento'}
                    </small>
                  </div>
                  {canManage && !isVoided ? (
                    <div className="row-actions">
                      <button
                        className="button button--secondary"
                        type="button"
                        onClick={() => onEditProduct(product)}
                      >
                        <Pencil size={16} aria-hidden="true" />
                        Corregir
                      </button>
                      <button
                        className="icon-button icon-button--danger"
                        type="button"
                        title="Anular producto usado"
                        aria-label="Anular producto usado"
                        onClick={() => onVoidProduct(product)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="work-session-empty-inline">
            <PackageCheck size={18} aria-hidden="true" />
            <span>No hay productos usados registrados.</span>
          </div>
        )}

        {canManage ? (
          <ProductUseComposer
            error={productError}
            isSaving={isAddingProduct}
            onSubmit={onAddProduct}
            products={products}
          />
        ) : (
          <div className="permission-note work-session-permission-note">
            <FileClock size={17} aria-hidden="true" />
            <span>
              {isTerminal
                ? 'La atencion esta cerrada. No se pueden agregar, corregir ni anular productos.'
                : 'No tienes permiso visual para gestionar productos en esta atencion. Si el backend responde 403, solo el profesional asignado o un ADMIN puede hacerlo.'}
            </span>
          </div>
        )}
      </section>

      <section className="work-session-section">
        <div className="work-session-section__heading">
          <div>
            <h3>Servicios realizados</h3>
            <span>{detail.services.length} registrados en esta atencion</span>
          </div>
        </div>

        {detail.services.length ? (
          <div className="work-session-services">
            {detail.services.map((service) => (
              <div className="work-session-service-row" key={service.id}>
                <div>
                  <strong>{service.serviceNameSnapshot}</strong>
                  <small>{optionalText(service.serviceDescriptionSnapshot)}</small>
                  <small>Agregado {formatDateTime(service.createdAt)}</small>
                </div>
                <div>
                  <span>Cantidad</span>
                  <strong>{formatQuantity(service.quantity)}</strong>
                </div>
                <div>
                  <span>Precio snapshot</span>
                  <strong>
                    {formatPrice(service.unitPriceCentsSnapshot, currencyCode)}
                  </strong>
                </div>
                {canManage ? (
                  <div className="row-actions">
                    <button
                      className="button button--secondary"
                      type="button"
                      onClick={() => onEditService(service)}
                    >
                      Editar cantidad
                    </button>
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      title="Eliminar servicio"
                      aria-label="Eliminar servicio"
                      onClick={() => onRemoveService(service)}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="work-session-empty-inline">
            <Stethoscope size={18} aria-hidden="true" />
            <span>No hay servicios realizados registrados.</span>
          </div>
        )}

        {canManage ? (
          <ServiceComposer
            error={serviceError}
            isSaving={isAddingService}
            onSubmit={onAddService}
            services={services}
          />
        ) : (
          <div className="permission-note work-session-permission-note">
            <FileClock size={17} aria-hidden="true" />
            <span>
              {isTerminal
                ? 'La atencion esta cerrada. Las acciones de edicion quedan bloqueadas.'
                : 'No tienes permiso visual para gestionar esta atencion. El backend sigue siendo la fuente de verdad.'}
            </span>
          </div>
        )}
      </section>
    </article>
  );
}

function InfoTile({
  helper,
  label,
  value,
}: {
  helper?: string;
  label: string;
  value: string;
}) {
  return (
    <div className="work-session-info-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      {helper ? <small>{helper}</small> : null}
    </div>
  );
}

function DirectWorkSessionForm({
  error,
  isSaving,
  labels,
  onCancel,
  onSubmit,
  pets,
  professionals,
  tutorsById,
}: {
  error: unknown;
  isSaving: boolean;
  labels: BusinessSettings['labels'];
  onCancel: () => void;
  onSubmit: (values: DirectWorkSessionFormValues) => void;
  pets: Pet[];
  professionals: InternalUser[];
  tutorsById: Map<string, Tutor>;
}) {
  const form = useForm<DirectWorkSessionFormValues>({
    defaultValues: {
      petId: pets[0]?.id ?? '',
      professionalId: '',
    },
    resolver: zodResolver(directWorkSessionSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset({ petId: pets[0]?.id ?? '', professionalId: '' });
  }, [pets, reset]);

  return (
    <form className="resource-form" onSubmit={handleSubmit(onSubmit)}>
      {pets.length === 0 ? (
        <div className="form-alert" role="alert">
          Necesitas crear una {lowerLabel(labels.pet)} antes de iniciar una
          atencion.
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="work-session-pet">{labels.pet}</label>
        <select id="work-session-pet" {...register('petId')}>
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

      <ProfessionalSelect
        professionals={professionals}
        selectProps={register('professionalId')}
      />

      {error ? (
        <FormAlert error={error} fallback="No se pudo iniciar la atencion." />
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

function AppointmentWorkSessionForm({
  appointments,
  error,
  isSaving,
  labels,
  onCancel,
  onSubmit,
  petsById,
  professionals,
  tutorsById,
}: {
  appointments: Appointment[];
  error: unknown;
  isSaving: boolean;
  labels: BusinessSettings['labels'];
  onCancel: () => void;
  onSubmit: (values: AppointmentWorkSessionFormValues) => void;
  petsById: Map<string, Pet>;
  professionals: InternalUser[];
  tutorsById: Map<string, Tutor>;
}) {
  const form = useForm<AppointmentWorkSessionFormValues>({
    defaultValues: {
      appointmentId: appointments[0]?.id ?? '',
      professionalId: '',
    },
    resolver: zodResolver(appointmentWorkSessionSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset({ appointmentId: appointments[0]?.id ?? '', professionalId: '' });
  }, [appointments, reset]);

  return (
    <form className="resource-form" onSubmit={handleSubmit(onSubmit)}>
      {appointments.length === 0 ? (
        <div className="form-alert" role="alert">
          No hay {lowerLabel(labels.appointment)} agendadas o confirmadas
          disponibles para iniciar.
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="work-session-appointment">{labels.appointment}</label>
        <select id="work-session-appointment" {...register('appointmentId')}>
          <option value="">Seleccionar {lowerLabel(labels.appointment)}</option>
          {appointments.map((appointment) => {
            const pet = petsById.get(appointment.petId);
            const tutor = pet ? tutorsById.get(pet.tutorId) : undefined;
            return (
              <option key={appointment.id} value={appointment.id}>
                {formatDateTime(appointment.startAt)} -{' '}
                {pet?.name ?? appointment.petId} - {getTutorName(tutor)}
              </option>
            );
          })}
        </select>
        {formState.errors.appointmentId ? (
          <p className="field-error">{formState.errors.appointmentId.message}</p>
        ) : null}
      </div>

      <ProfessionalSelect
        professionals={professionals}
        selectProps={register('professionalId')}
      />

      {error ? (
        <FormAlert
          error={error}
          fallback="No se pudo iniciar la atencion desde la cita."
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
          disabled={isSaving || appointments.length === 0}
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

function ProfessionalSelect({
  professionals,
  selectProps,
}: {
  professionals: InternalUser[];
  selectProps: UseFormRegisterReturn<'professionalId'>;
}) {
  return (
    <div className="field">
      <label htmlFor={selectProps.name}>Profesional asignado</label>
      <select id={selectProps.name} {...selectProps}>
        <option value="">Usuario actual</option>
        {professionals.map((professional) => (
          <option key={professional.id} value={professional.id}>
            {professional.name} - {professional.role}
          </option>
        ))}
      </select>
      {professionals.length === 0 ? (
        <small className="work-session-form-hint">
          Si no hay profesionales disponibles, el backend intentara usar el
          usuario autenticado.
        </small>
      ) : null}
    </div>
  );
}

function ServiceComposer({
  error,
  isSaving,
  onSubmit,
  services,
}: {
  error: unknown;
  isSaving: boolean;
  onSubmit: (values: ServiceFormValues) => void;
  services: Service[];
}) {
  const form = useForm<ServiceFormValues>({
    defaultValues: {
      quantity: '1',
      serviceId: services[0]?.id ?? '',
    },
    resolver: zodResolver(serviceSchema),
  });
  const { formState, handleSubmit, register, reset } = form;

  useEffect(() => {
    reset({
      quantity: '1',
      serviceId: services[0]?.id ?? '',
    });
  }, [services, reset]);

  function submit(values: ServiceFormValues) {
    onSubmit(values);
    reset({
      quantity: '1',
      serviceId: services[0]?.id ?? '',
    });
  }

  return (
    <form className="work-session-service-composer" onSubmit={handleSubmit(submit)}>
      <div className="field">
        <label htmlFor="work-session-service">Servicio</label>
        <select id="work-session-service" {...register('serviceId')}>
          <option value="">Seleccionar servicio</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
        {formState.errors.serviceId ? (
          <p className="field-error">{formState.errors.serviceId.message}</p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="work-session-service-quantity">Cantidad</label>
        <input
          id="work-session-service-quantity"
          inputMode="decimal"
          min="0.001"
          step="0.001"
          type="number"
          {...register('quantity')}
        />
        {formState.errors.quantity ? (
          <p className="field-error">{formState.errors.quantity.message}</p>
        ) : null}
      </div>

      <button
        className="button button--primary"
        type="submit"
        disabled={isSaving || services.length === 0}
      >
        {isSaving ? (
          <Loader2 className="spin" size={17} aria-hidden="true" />
        ) : (
          <Plus size={17} aria-hidden="true" />
        )}
        Agregar servicio
      </button>

      {services.length === 0 ? (
        <small className="work-session-form-hint">
          No hay servicios activos disponibles para agregar.
        </small>
      ) : null}

      {error ? (
        <div className="work-session-service-composer__error">
          <FormAlert error={error} fallback="No se pudo agregar el servicio." />
        </div>
      ) : null}
    </form>
  );
}

function ProductUseComposer({
  error,
  isSaving,
  onSubmit,
  products,
}: {
  error: unknown;
  isSaving: boolean;
  onSubmit: (values: ProductUseFormValues) => void;
  products: Product[];
}) {
  const [search, setSearch] = useState('');
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return products;
    }

    return products.filter((product) =>
      [
        product.name,
        product.brand,
        product.internalCode,
        product.barcode,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(term)),
    );
  }, [products, search]);
  const form = useForm<ProductUseFormValues>({
    defaultValues: {
      productId: filteredProducts[0]?.id ?? '',
      quantity: '1',
    },
    resolver: zodResolver(productUseSchema),
  });
  const { formState, handleSubmit, register, reset, watch } = form;
  const selectedProductId = watch('productId');
  const selectedProduct = products.find(
    (product) => product.id === selectedProductId,
  );

  useEffect(() => {
    reset({
      productId: filteredProducts[0]?.id ?? '',
      quantity: '1',
    });
  }, [filteredProducts, reset]);

  function submit(values: ProductUseFormValues) {
    onSubmit(values);
    reset({
      productId: filteredProducts[0]?.id ?? '',
      quantity: '1',
    });
  }

  return (
    <form className="work-session-product-composer" onSubmit={handleSubmit(submit)}>
      <div className="field work-session-product-search">
        <label htmlFor="work-session-product-search">Buscar producto</label>
        <div className="search-field">
          <Search size={17} aria-hidden="true" />
          <input
            id="work-session-product-search"
            placeholder="Nombre, codigo interno o barcode"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="work-session-product">Producto</label>
        <select id="work-session-product" {...register('productId')}>
          <option value="">Seleccionar producto</option>
          {filteredProducts.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} - {product.internalCode ?? product.barcode ?? 'sin codigo'}
            </option>
          ))}
        </select>
        {formState.errors.productId ? (
          <p className="field-error">{formState.errors.productId.message}</p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="work-session-product-quantity">Cantidad</label>
        <input
          id="work-session-product-quantity"
          inputMode="decimal"
          min="0.001"
          step="0.001"
          type="number"
          {...register('quantity')}
        />
        {formState.errors.quantity ? (
          <p className="field-error">{formState.errors.quantity.message}</p>
        ) : null}
      </div>

      {selectedProduct ? (
        <div className="work-session-product-snapshot">
          <InfoTile
            label="Stock actual"
            value={formatQuantity(selectedProduct.currentStock)}
            helper={
              selectedProduct.controlsStock
                ? 'Si controla stock, se descontara al guardar.'
                : 'No controla stock.'
            }
          />
          <InfoTile
            label="Unidad"
            value={productUnitLabels[selectedProduct.unitOfMeasure]}
          />
          <InfoTile
            label="Control stock"
            value={selectedProduct.controlsStock ? 'Si' : 'No'}
          />
        </div>
      ) : null}

      <button
        className="button button--primary"
        type="submit"
        disabled={isSaving || filteredProducts.length === 0}
      >
        {isSaving ? (
          <Loader2 className="spin" size={17} aria-hidden="true" />
        ) : (
          <Plus size={17} aria-hidden="true" />
        )}
        Agregar producto
      </button>

      {filteredProducts.length === 0 ? (
        <small className="work-session-form-hint">
          No hay productos activos que coincidan con la busqueda.
        </small>
      ) : null}

      {error ? (
        <div className="work-session-service-composer__error">
          <FormAlert error={error} fallback="No se pudo agregar el producto." />
        </div>
      ) : null}
    </form>
  );
}

function QuantityForm({
  error,
  helper,
  initialQuantity,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  helper?: string;
  initialQuantity: string;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (values: QuantityFormValues) => void;
}) {
  const form = useForm<QuantityFormValues>({
    defaultValues: {
      quantity: formatQuantityInput(initialQuantity),
    },
    resolver: zodResolver(quantitySchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  useEffect(() => {
    reset({ quantity: formatQuantityInput(initialQuantity) });
  }, [initialQuantity, reset]);

  return (
    <form className="resource-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="field">
        <label htmlFor="work-session-edit-quantity">Cantidad</label>
        <input
          id="work-session-edit-quantity"
          inputMode="decimal"
          min="0.001"
          step="0.001"
          type="number"
          {...register('quantity')}
        />
        {formState.errors.quantity ? (
          <p className="field-error">{formState.errors.quantity.message}</p>
        ) : null}
        {helper ? <p className="field-hint">{helper}</p> : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo actualizar la cantidad." />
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

function CompleteWorkSessionForm({
  error,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (values: CompleteFormValues) => void;
}) {
  const form = useForm<CompleteFormValues>({
    defaultValues: {
      diagnosis: '',
      notes: '',
      treatment: '',
    },
    resolver: zodResolver(completeSchema),
  });
  const { formState, handleSubmit, register } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  return (
    <form className="resource-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="sensitive-note">
        <FileText size={18} aria-hidden="true" />
        <span>
          Notas, diagnostico y tratamiento se enviaran solo al cierre clinico.
          La lista de atenciones no muestra este contenido.
        </span>
      </div>

      <div className="field">
        <label htmlFor="work-session-complete-notes">Notas clinicas</label>
        <textarea id="work-session-complete-notes" rows={6} {...register('notes')} />
        {formState.errors.notes ? (
          <p className="field-error">{formState.errors.notes.message}</p>
        ) : null}
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="work-session-complete-diagnosis">Diagnostico</label>
          <textarea
            id="work-session-complete-diagnosis"
            rows={5}
            {...register('diagnosis')}
          />
          {formState.errors.diagnosis ? (
            <p className="field-error">{formState.errors.diagnosis.message}</p>
          ) : null}
        </div>
        <div className="field">
          <label htmlFor="work-session-complete-treatment">Tratamiento</label>
          <textarea
            id="work-session-complete-treatment"
            rows={5}
            {...register('treatment')}
          />
          {formState.errors.treatment ? (
            <p className="field-error">{formState.errors.treatment.message}</p>
          ) : null}
        </div>
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo completar la atencion." />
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
          ) : (
            <CheckCircle2 size={17} aria-hidden="true" />
          )}
          Completar atencion
        </button>
      </div>
    </form>
  );
}

function CancelWorkSessionForm({
  error,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (values: CancelFormValues) => void;
}) {
  const form = useForm<CancelFormValues>({
    defaultValues: {
      cancellationReason: '',
    },
    resolver: zodResolver(cancelSchema),
  });
  const { formState, handleSubmit, register } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);

  return (
    <form className="resource-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="field">
        <label htmlFor="work-session-cancel-reason">Motivo obligatorio</label>
        <textarea
          id="work-session-cancel-reason"
          rows={5}
          {...register('cancellationReason')}
        />
        {formState.errors.cancellationReason ? (
          <p className="field-error">
            {formState.errors.cancellationReason.message}
          </p>
        ) : null}
      </div>

      {error ? (
        <FormAlert error={error} fallback="No se pudo cancelar la atencion." />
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
        <button className="button button--danger" type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <Ban size={17} aria-hidden="true" />
          )}
          Cancelar atencion
        </button>
      </div>
    </form>
  );
}

function getTutorName(tutor: Tutor | undefined) {
  return tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor no encontrado';
}

function formatProductCode(product: WorkSessionProduct) {
  const codes = [
    product.productInternalCodeSnapshot
      ? `Codigo: ${product.productInternalCodeSnapshot}`
      : null,
    product.productBarcodeSnapshot
      ? `Barcode: ${product.productBarcodeSnapshot}`
      : null,
  ].filter(Boolean);

  return codes.join(' - ') || 'Sin codigo interno ni barcode';
}

function hasAtMostThreeDecimals(value: string) {
  const [, decimals = ''] = value.split('.');
  return decimals.length <= 3;
}

function formatQuantity(value: string) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? String(numberValue) : value;
}

function formatQuantityInput(value: string) {
  return formatQuantity(value);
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

async function invalidateWorkSessions(
  queryClient: ReturnType<typeof useQueryClient>,
  workSessionId: string | null,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['work-sessions'] }),
    workSessionId
      ? queryClient.invalidateQueries({ queryKey: ['work-session', workSessionId] })
      : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['activity', 'WORK_SESSION'] }),
  ]);
}

async function invalidateWorkSessionProducts(
  queryClient: ReturnType<typeof useQueryClient>,
  workSessionId: string | null,
  productId: string | null,
) {
  await Promise.all([
    invalidateWorkSessions(queryClient, workSessionId),
    queryClient.invalidateQueries({ queryKey: ['products'] }),
    queryClient.invalidateQueries({ queryKey: ['products', 'work-session-lookup'] }),
    queryClient.invalidateQueries({ queryKey: ['inventory-summary'] }),
    productId
      ? queryClient.invalidateQueries({ queryKey: ['product', productId] })
      : Promise.resolve(),
    productId
      ? queryClient.invalidateQueries({
          queryKey: ['inventory-movements', productId],
        })
      : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['activity', 'PRODUCT'] }),
  ]);
}
