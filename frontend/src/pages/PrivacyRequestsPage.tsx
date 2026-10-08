import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Download,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  anonymizePrivacyRequestCustomer,
  blockPrivacyRequestCustomer,
  createPrivacyRequest,
  exportPrivacyRequestData,
  getPrivacyRequest,
  listCustomers,
  listPrivacyRequests,
  updatePrivacyRequest,
  type CreatePrivacyRequestInput,
  type Customer,
  type PrivacyRequest,
  type PrivacyRequestStatus,
  type PrivacyRequestType,
  type TutorPrivacyStatus,
  type UpdatePrivacyRequestInput,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import {
  ResourceDialog,
  useDialogPresence,
} from '../components/ResourceDialog';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  dateTimeInputToIso,
  formatDateTime,
  optionalText,
  toDateTimeInputValue,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const privacyRequestStatusLabels: Record<PrivacyRequestStatus, string> = {
  CANCELLED: 'Cancelada',
  COMPLETED: 'Completada',
  IN_REVIEW: 'En revision',
  RECEIVED: 'Recibida',
  REJECTED: 'Rechazada',
};

const privacyRequestTypeLabels: Record<PrivacyRequestType, string> = {
  ACCESS: 'Acceso',
  BLOCKING: 'Bloqueo',
  ERASURE: 'Supresion',
  OPPOSITION: 'Oposicion',
  OTHER: 'Otra',
  PORTABILITY: 'Portabilidad',
  RECTIFICATION: 'Rectificacion',
};

const customerPrivacyStatusLabels: Record<TutorPrivacyStatus, string> = {
  ACTIVE: 'Activo',
  ANONYMIZED: 'Anonimizado',
  BLOCKED: 'Bloqueado',
};

const privacyRequestStatuses = Object.keys(
  privacyRequestStatusLabels,
) as PrivacyRequestStatus[];

const privacyRequestTypes = Object.keys(
  privacyRequestTypeLabels,
) as PrivacyRequestType[];

const terminalPrivacyRequestStatuses = new Set<PrivacyRequestStatus>([
  'CANCELLED',
  'COMPLETED',
  'REJECTED',
]);

type CreateDialogState = {
  mode: 'create';
};

type CreateFormState = {
  customerId: string;
  description: string;
  dueAt: string;
  internalNotes: string;
  receivedAt: string;
  requesterEmail: string;
  requesterName: string;
  requesterPhone: string;
  subjectEmail: string;
  subjectName: string;
  subjectPhone: string;
  type: PrivacyRequestType;
};

type UpdateFormState = {
  dueAt: string;
  internalNotes: string;
  resolutionSummary: string;
  status: PrivacyRequestStatus;
};

export function PrivacyRequestsPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const createDialog = useDialogPresence<CreateDialogState>();
  const [statusFilter, setStatusFilter] =
    useState<PrivacyRequestStatus | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] =
    useState<PrivacyRequestType | 'ALL'>('ALL');
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const listFilter = useMemo(
    () => ({
      customerId: customerFilter === 'ALL' ? undefined : customerFilter,
      search,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      type: typeFilter === 'ALL' ? undefined : typeFilter,
    }),
    [customerFilter, search, statusFilter, typeFilter],
  );

  const requestsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPrivacyRequests(token!, listFilter),
    queryKey: ['privacy-requests', token, listFilter],
  });

  const selectedRequestQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => getPrivacyRequest(token!, selectedId!),
    queryKey: ['privacy-request', token, selectedId],
  });

  const customersQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listCustomers(token!),
    queryKey: ['customers', 'privacy-request-lookup'],
  });

  const createMutation = useMutation({
    mutationFn: (input: CreatePrivacyRequestInput) =>
      createPrivacyRequest(token!, input),
    onSuccess: async (request) => {
      createDialog.close();
      setSelectedId(request.id);
      await invalidatePrivacyRequests(queryClient, request.id);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: {
      id: string;
      update: UpdatePrivacyRequestInput;
    }) => updatePrivacyRequest(token!, input.id, input.update),
    onSuccess: async (request) => {
      setSelectedId(request.id);
      await invalidatePrivacyRequests(queryClient, request.id);
    },
  });

  const exportMutation = useMutation({
    mutationFn: (id: string) => exportPrivacyRequestData(token!, id),
    onSuccess: ({ blob, filename }) => downloadBlob(blob, filename),
  });

  const blockCustomerMutation = useMutation({
    mutationFn: (id: string) => blockPrivacyRequestCustomer(token!, id),
    onSuccess: async (request) => {
      if (request.customerId) {
        updateCustomerPrivacyCache(queryClient, request.customerId, 'BLOCKED');
      }

      await invalidatePrivacyDataActions(queryClient);
    },
  });

  const anonymizeCustomerMutation = useMutation({
    mutationFn: (id: string) => anonymizePrivacyRequestCustomer(token!, id),
    onSuccess: async (request) => {
      if (request.customerId) {
        updateCustomerPrivacyCache(
          queryClient,
          request.customerId,
          'ANONYMIZED',
        );
      }

      await invalidatePrivacyDataActions(queryClient);
    },
  });

  useRedirectOnUnauthorized(requestsQuery.error);
  useRedirectOnUnauthorized(selectedRequestQuery.error);
  useRedirectOnUnauthorized(customersQuery.error);
  useRedirectOnUnauthorized(createMutation.error);
  useRedirectOnUnauthorized(updateMutation.error);
  useRedirectOnUnauthorized(exportMutation.error);
  useRedirectOnUnauthorized(blockCustomerMutation.error);
  useRedirectOnUnauthorized(anonymizeCustomerMutation.error);

  const requests = requestsQuery.data ?? [];
  const customers = customersQuery.data ?? [];
  const selectedRequest = selectedRequestQuery.data;
  const isRefreshing =
    requestsQuery.isFetching ||
    selectedRequestQuery.isFetching ||
    customersQuery.isFetching;
  const summary = useMemo(() => summarizePrivacyRequests(requests), [requests]);

  useEffect(() => {
    if (!selectedId && requests.length > 0) {
      setSelectedId(requests[0].id);
    }
  }, [requests, selectedId]);

  useEffect(() => {
    if (
      selectedId &&
      !requestsQuery.isFetching &&
      requests.length > 0 &&
      !requests.some((request) => request.id === selectedId)
    ) {
      setSelectedId(requests[0].id);
    }

    if (selectedId && !requestsQuery.isFetching && requests.length === 0) {
      setSelectedId(null);
    }
  }, [requests, requestsQuery.isFetching, selectedId]);

  return (
    <div className="resource-page privacy-requests-page">
      <section className="page-heading">
        <div>
          <p>Administracion</p>
          <h1>Privacidad</h1>
        </div>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            createMutation.reset();
            createDialog.open({ mode: 'create' });
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Crear solicitud
        </button>
      </section>

      <div className="permission-note" role="status">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>
          Gestion operativa. Plazos y resoluciones requieren validacion legal.
        </span>
      </div>

      <PrivacyRequestSummary summary={summary} />

      <section className="resource-panel">
        <div className="resource-toolbar privacy-requests-toolbar">
          <div className="toolbar-summary">
            <strong>{requests.length}</strong>
            <span>solicitudes visibles</span>
          </div>

          <label className="toolbar-select">
            Estado
            <select
              value={statusFilter}
              onChange={(event) => {
                setSelectedId(null);
                setStatusFilter(
                  event.target.value as PrivacyRequestStatus | 'ALL',
                );
              }}
            >
              <option value="ALL">Todos</option>
              {privacyRequestStatuses.map((status) => (
                <option key={status} value={status}>
                  {privacyRequestStatusLabels[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="toolbar-select">
            Tipo
            <select
              value={typeFilter}
              onChange={(event) => {
                setSelectedId(null);
                setTypeFilter(event.target.value as PrivacyRequestType | 'ALL');
              }}
            >
              <option value="ALL">Todos</option>
              {privacyRequestTypes.map((type) => (
                <option key={type} value={type}>
                  {privacyRequestTypeLabels[type]}
                </option>
              ))}
            </select>
          </label>

          <label className="toolbar-select privacy-requests-customer-filter">
            Cliente
            <select
              value={customerFilter}
              onChange={(event) => {
                setSelectedId(null);
                setCustomerFilter(event.target.value);
              }}
            >
              <option value="ALL">Todos</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {getCustomerName(customer)}
                </option>
              ))}
            </select>
          </label>

          <label className="search-field">
            <span className="sr-only">Buscar solicitud</span>
            <Search size={17} aria-hidden="true" />
            <input
              placeholder="Buscar solicitante, titular o email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void requestsQuery.refetch();
              void customersQuery.refetch();
              if (selectedId) {
                void selectedRequestQuery.refetch();
              }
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

        {requestsQuery.isLoading ? (
          <LoadingState label="Cargando solicitudes" />
        ) : requestsQuery.isError ? (
          <ErrorState
            error={requestsQuery.error}
            fallback="No se pudieron cargar las solicitudes de privacidad."
            onRetry={() => void requestsQuery.refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No hay solicitudes para estos filtros"
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => createDialog.open({ mode: 'create' })}
              >
                <Plus size={17} aria-hidden="true" />
                Crear solicitud
              </button>
            }
          >
            Ajusta filtros o registra una solicitud interna nueva.
          </EmptyState>
        ) : (
          <div className="privacy-requests-workspace">
            <PrivacyRequestList
              requests={requests}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />

            <div className="privacy-request-detail-panel">
              {selectedRequestQuery.isLoading ? (
                <LoadingState label="Cargando detalle" />
              ) : selectedRequestQuery.isError ? (
                <ErrorState
                  error={selectedRequestQuery.error}
                  fallback="No se pudo cargar el detalle de la solicitud."
                  onRetry={() => void selectedRequestQuery.refetch()}
                />
              ) : selectedRequest ? (
                <PrivacyRequestDetail
                  customers={customers}
                  error={updateMutation.error}
                  exportError={
                    exportMutation.variables === selectedRequest.id
                      ? exportMutation.error
                      : null
                  }
                  exportSucceeded={
                    exportMutation.variables === selectedRequest.id &&
                    exportMutation.isSuccess
                  }
                  dataActionError={
                    blockCustomerMutation.variables === selectedRequest.id
                      ? blockCustomerMutation.error
                      : anonymizeCustomerMutation.variables ===
                          selectedRequest.id
                        ? anonymizeCustomerMutation.error
                        : null
                  }
                  dataActionSucceeded={
                    blockCustomerMutation.variables === selectedRequest.id &&
                    blockCustomerMutation.isSuccess
                      ? 'BLOCKED'
                      : anonymizeCustomerMutation.variables ===
                            selectedRequest.id &&
                          anonymizeCustomerMutation.isSuccess
                        ? 'ANONYMIZED'
                        : null
                  }
                  isExporting={
                    exportMutation.variables === selectedRequest.id &&
                    exportMutation.isPending
                  }
                  isBlockingCustomer={
                    blockCustomerMutation.variables === selectedRequest.id &&
                    blockCustomerMutation.isPending
                  }
                  isAnonymizingCustomer={
                    anonymizeCustomerMutation.variables === selectedRequest.id &&
                    anonymizeCustomerMutation.isPending
                  }
                  isSaving={updateMutation.isPending}
                  request={selectedRequest}
                  onAnonymizeCustomer={() => {
                    anonymizeCustomerMutation.reset();
                    blockCustomerMutation.reset();
                    if (
                      window.confirm(
                        'Confirmas anonimizar el registro maestro actual del cliente? Esta accion minimiza nombre/contacto actual y conserva historicos/snapshots.',
                      )
                    ) {
                      anonymizeCustomerMutation.mutate(selectedRequest.id);
                    }
                  }}
                  onBlockCustomer={() => {
                    blockCustomerMutation.reset();
                    anonymizeCustomerMutation.reset();
                    if (
                      window.confirm(
                        'Confirmas bloquear operativamente este cliente? Esta accion no borra datos historicos.',
                      )
                    ) {
                      blockCustomerMutation.mutate(selectedRequest.id);
                    }
                  }}
                  onExport={() => exportMutation.mutate(selectedRequest.id)}
                  onSubmit={(update) =>
                    updateMutation.mutate({
                      id: selectedRequest.id,
                      update,
                    })
                  }
                />
              ) : (
                <EmptyState title="Selecciona una solicitud">
                  El detalle operativo aparecera aqui.
                </EmptyState>
              )}
            </div>
          </div>
        )}
      </section>

      {createDialog.value ? (
        <ResourceDialog
          title="Crear solicitud de titular"
          subtitle="Registro interno acotado; no adjunta documentos ni ejecuta acciones automaticas."
          isClosing={createDialog.isClosing}
          onClose={createDialog.close}
        >
          <PrivacyRequestCreateForm
            customers={customers}
            error={createMutation.error}
            isSaving={createMutation.isPending}
            onCancel={createDialog.close}
            onSubmit={(input) => createMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function PrivacyRequestSummary({
  summary,
}: {
  summary: Record<PrivacyRequestStatus, number>;
}) {
  return (
    <section className="privacy-requests-summary" aria-label="Resumen">
      {privacyRequestStatuses.map((status) => (
        <div key={status} className="work-session-info-tile">
          <span>{privacyRequestStatusLabels[status]}</span>
          <strong>{summary[status]}</strong>
          <small>{status}</small>
        </div>
      ))}
    </section>
  );
}

function PrivacyRequestList({
  onSelect,
  requests,
  selectedId,
}: {
  onSelect: (id: string) => void;
  requests: PrivacyRequest[];
  selectedId: string | null;
}) {
  return (
    <div className="privacy-request-list" role="list">
      {requests.map((request) => (
        <button
          key={request.id}
          className={`privacy-request-list-item ${
            selectedId === request.id ? 'privacy-request-list-item--active' : ''
          }`}
          type="button"
          onClick={() => onSelect(request.id)}
        >
          <span
            className={`status-chip status-chip--${request.status.toLowerCase()}`}
          >
            {privacyRequestStatusLabels[request.status]}
          </span>
          <strong>{privacyRequestTypeLabels[request.type]}</strong>
          <small>Solicita: {request.requesterName}</small>
          <small>Titular: {request.subjectName}</small>
          <span>{formatDateTime(request.receivedAt)}</span>
        </button>
      ))}
    </div>
  );
}

function PrivacyRequestDetail({
  customers,
  dataActionError,
  dataActionSucceeded,
  error,
  exportError,
  exportSucceeded,
  isAnonymizingCustomer,
  isBlockingCustomer,
  isExporting,
  isSaving,
  onAnonymizeCustomer,
  onBlockCustomer,
  onExport,
  onSubmit,
  request,
}: {
  customers: Customer[];
  dataActionError: unknown;
  dataActionSucceeded: TutorPrivacyStatus | null;
  error: unknown;
  exportError: unknown;
  exportSucceeded: boolean;
  isAnonymizingCustomer: boolean;
  isBlockingCustomer: boolean;
  isExporting: boolean;
  isSaving: boolean;
  onAnonymizeCustomer: () => void;
  onBlockCustomer: () => void;
  onExport: () => void;
  onSubmit: (input: UpdatePrivacyRequestInput) => void;
  request: PrivacyRequest;
}) {
  const linkedCustomer = customers.find(
    (customer) => customer.id === request.customerId,
  );
  const isTerminal = terminalPrivacyRequestStatuses.has(request.status);

  return (
    <article className="privacy-request-detail">
      <header className="quote-detail__header">
        <div>
          <span
            className={`status-chip status-chip--${request.status.toLowerCase()}`}
          >
            {privacyRequestStatusLabels[request.status]}
          </span>
          <h2>{privacyRequestTypeLabels[request.type]}</h2>
          <p>
            Recibida {formatDateTime(request.receivedAt)} - Titular{' '}
            {request.subjectName}
          </p>
        </div>
        <div className="quote-detail__actions">
          <span className="status-chip status-chip--converted">
            {request.type}
          </span>
        </div>
      </header>

      <div className="quote-meta-grid">
        <InfoTile label="Solicitante" value={request.requesterName} />
        <InfoTile label="Email solicitante" value={request.requesterEmail} />
        <InfoTile label="Cliente vinculado" value={linkedCustomer ? getCustomerName(linkedCustomer) : 'No vinculado'} />
        <InfoTile label="Vencimiento operativo" value={request.dueAt ? formatDateTime(request.dueAt) : 'No definido'} />
      </div>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Datos registrados</h3>
            <p>Campos acotados para gestion interna.</p>
          </div>
          <FileText size={18} aria-hidden="true" />
        </div>
        <div className="privacy-request-data-grid">
          <InfoTile label="Telefono solicitante" value={optionalText(request.requesterPhone)} />
          <InfoTile label="Titular" value={request.subjectName} />
          <InfoTile label="Email titular" value={optionalText(request.subjectEmail)} />
          <InfoTile label="Telefono titular" value={optionalText(request.subjectPhone)} />
        </div>
      </section>

      <section className="quote-section">
        <h3>Descripcion</h3>
        <p>{optionalText(request.description)}</p>
      </section>

      <section className="quote-section">
        <h3>Notas internas</h3>
        <p>{optionalText(request.internalNotes)}</p>
      </section>

      <section className="quote-section">
        <h3>Resumen de resolucion</h3>
        <p>{optionalText(request.resolutionSummary)}</p>
        {request.resolvedAt ? (
          <p>Resuelta {formatDateTime(request.resolvedAt)}</p>
        ) : null}
      </section>

      <PrivacyRequestDataActions
        customer={linkedCustomer}
        error={dataActionError}
        isAnonymizing={isAnonymizingCustomer}
        isBlocking={isBlockingCustomer}
        request={request}
        succeededAction={dataActionSucceeded}
        onAnonymize={onAnonymizeCustomer}
        onBlock={onBlockCustomer}
      />

      <section className="quote-section privacy-export-section">
        <div className="quote-section__heading">
          <div>
            <h3>Exportacion JSON</h3>
            <p>Exportacion operativa preparada tecnicamente.</p>
          </div>
          <Download size={18} aria-hidden="true" />
        </div>
        <p className="field-hint">
          Revisa el contenido antes de entregarlo formalmente. Puede requerir
          validacion legal.
        </p>
        {request.customerId ? (
          <button
            className="button button--secondary"
            type="button"
            disabled={isExporting}
            onClick={onExport}
          >
            {isExporting ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <Download size={17} aria-hidden="true" />
            )}
            {isExporting ? 'Descargando' : 'Descargar exportacion JSON'}
          </button>
        ) : (
          <p className="form-note">
            La solicitud necesita un cliente vinculado para exportar datos.
          </p>
        )}
        {exportSucceeded ? (
          <div className="success-note" role="status">
            <Download size={17} aria-hidden="true" />
            <span>Descarga iniciada. Archivo JSON preparado.</span>
          </div>
        ) : null}
        {exportError ? (
          <FormAlert
            error={exportError}
            fallback="No se pudo descargar la exportacion JSON."
          />
        ) : null}
      </section>

      {isTerminal ? (
        <div className="permission-note">
          <Ban size={17} aria-hidden="true" />
          <span>
            La solicitud esta terminal. El cambio de estado queda bloqueado en
            la interfaz.
          </span>
        </div>
      ) : null}

      <PrivacyRequestUpdateForm
        error={error}
        isSaving={isSaving}
        request={request}
        onSubmit={onSubmit}
      />
    </article>
  );
}

function PrivacyRequestDataActions({
  customer,
  error,
  isAnonymizing,
  isBlocking,
  onAnonymize,
  onBlock,
  request,
  succeededAction,
}: {
  customer: Customer | undefined;
  error: unknown;
  isAnonymizing: boolean;
  isBlocking: boolean;
  onAnonymize: () => void;
  onBlock: () => void;
  request: PrivacyRequest;
  succeededAction: TutorPrivacyStatus | null;
}) {
  const hasCustomer = Boolean(request.customerId);
  const status = customer?.privacyStatus;
  const actionsDisabled = !hasCustomer || isBlocking || isAnonymizing;

  return (
    <section className="quote-section privacy-data-actions-section">
      <div className="quote-section__heading">
        <div>
          <h3>Acciones de datos</h3>
          <p>Acciones administrativas sobre el registro maestro actual.</p>
        </div>
        <ShieldCheck size={18} aria-hidden="true" />
      </div>

      <div className="privacy-data-actions-status">
        <InfoTile
          label="Estado privacidad cliente"
          value={status ? customerPrivacyStatusLabels[status] : 'No disponible'}
        />
        <InfoTile
          label="Ultima accion fuente"
          value={optionalText(customer?.privacyActionSourceRequestId)}
        />
        <InfoTile
          label="Bloqueado"
          value={
            customer?.privacyBlockedAt
              ? formatDateTime(customer.privacyBlockedAt)
              : 'No'
          }
        />
        <InfoTile
          label="Anonimizado"
          value={
            customer?.privacyAnonymizedAt
              ? formatDateTime(customer.privacyAnonymizedAt)
              : 'No'
          }
        />
      </div>

      <div className="permission-note privacy-data-actions-warning">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>
          Estas acciones afectan el registro maestro actual. Historicos y
          snapshots pueden conservarse por trazabilidad. Requiere validacion
          legal.
        </span>
      </div>

      {!hasCustomer ? (
        <p className="form-note">
          Vincula un cliente antes de ejecutar esta accion.
        </p>
      ) : null}

      <div className="privacy-data-actions-buttons">
        <button
          className="button button--secondary"
          type="button"
          disabled={actionsDisabled}
          onClick={onBlock}
        >
          {isBlocking ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <Ban size={17} aria-hidden="true" />
          )}
          {isBlocking ? 'Bloqueando' : 'Bloquear cliente'}
        </button>
        <button
          className="button button--danger"
          type="button"
          disabled={actionsDisabled}
          onClick={onAnonymize}
        >
          {isAnonymizing ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <Ban size={17} aria-hidden="true" />
          )}
          {isAnonymizing ? 'Anonimizando' : 'Anonimizar cliente'}
        </button>
      </div>

      {succeededAction ? (
        <div className="success-note" role="status">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>
            {succeededAction === 'BLOCKED'
              ? 'Cliente bloqueado operativamente.'
              : 'Cliente anonimizado en el registro maestro actual.'}
          </span>
        </div>
      ) : null}

      {error ? (
        <FormAlert
          error={error}
          fallback="No se pudo ejecutar la accion de datos."
        />
      ) : null}
    </section>
  );
}

function PrivacyRequestUpdateForm({
  error,
  isSaving,
  onSubmit,
  request,
}: {
  error: unknown;
  isSaving: boolean;
  onSubmit: (input: UpdatePrivacyRequestInput) => void;
  request: PrivacyRequest;
}) {
  const [form, setForm] = useState<UpdateFormState>(
    getUpdateFormDefaults(request),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const isTerminal = terminalPrivacyRequestStatuses.has(request.status);
  const isDirty =
    form.status !== request.status ||
    toNullableString(form.internalNotes) !== request.internalNotes ||
    toNullableString(form.resolutionSummary) !== request.resolutionSummary ||
    form.dueAt !== toDateTimeInputValue(request.dueAt);
  const { confirmDiscard } = useUnsavedChanges(isDirty);

  useEffect(() => {
    setForm(getUpdateFormDefaults(request));
    setFormError(null);
  }, [request]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextResolutionSummary = toNullableString(form.resolutionSummary);
    if (
      (form.status === 'COMPLETED' || form.status === 'REJECTED') &&
      !nextResolutionSummary
    ) {
      setFormError('Agrega un resumen de resolucion para completar o rechazar.');
      return;
    }

    const update: UpdatePrivacyRequestInput = {};

    if (!isTerminal && form.status !== request.status) {
      update.status = form.status;
    }

    const internalNotes = toNullableString(form.internalNotes);
    if (internalNotes !== request.internalNotes) {
      update.internalNotes = internalNotes;
    }

    if (nextResolutionSummary !== request.resolutionSummary) {
      update.resolutionSummary = nextResolutionSummary;
    }

    const currentDueAt = toDateTimeInputValue(request.dueAt);
    if (form.dueAt && form.dueAt !== currentDueAt) {
      update.dueAt = dateTimeInputToIso(form.dueAt);
    }

    if (Object.keys(update).length === 0) {
      setFormError('Modifica al menos un campo antes de guardar.');
      return;
    }

    onSubmit(update);
  }

  return (
    <form className="resource-form privacy-request-update-form" onSubmit={submit}>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-request-status">Estado</label>
          <select
            id="privacy-request-status"
            disabled={isTerminal}
            value={form.status}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                status: event.target.value as PrivacyRequestStatus,
              }))
            }
          >
            {privacyRequestStatuses.map((status) => (
              <option key={status} value={status}>
                {privacyRequestStatusLabels[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="privacy-request-due-at">
            Vencimiento operativo
          </label>
          <input
            id="privacy-request-due-at"
            type="datetime-local"
            value={form.dueAt}
            onChange={(event) =>
              setForm((current) => ({ ...current, dueAt: event.target.value }))
            }
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="privacy-request-internal-notes">Notas internas</label>
        <textarea
          id="privacy-request-internal-notes"
          rows={4}
          value={form.internalNotes}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              internalNotes: event.target.value,
            }))
          }
        />
      </div>

      <div className="field">
        <label htmlFor="privacy-request-resolution">
          Resumen de resolucion
        </label>
        <textarea
          id="privacy-request-resolution"
          rows={4}
          value={form.resolutionSummary}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              resolutionSummary: event.target.value,
            }))
          }
        />
        <p className="field-hint">
          Obligatorio para completar o rechazar. No reemplaza validacion legal.
        </p>
      </div>

      {formError ? <p className="form-alert">{formError}</p> : null}
      {error ? (
        <FormAlert
          error={error}
          fallback="No se pudo actualizar la solicitud."
        />
      ) : null}

      <div className="form-actions">
        <button
          className="button button--secondary"
          type="button"
          onClick={() => {
            if (confirmDiscard()) {
              setForm(getUpdateFormDefaults(request));
              setFormError(null);
            }
          }}
        >
          Restaurar
        </button>
        <button className="button button--primary" type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <Save size={17} aria-hidden="true" />
          )}
          Guardar
        </button>
      </div>
    </form>
  );
}

function PrivacyRequestCreateForm({
  customers,
  error,
  isSaving,
  onCancel,
  onSubmit,
}: {
  customers: Customer[];
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: CreatePrivacyRequestInput) => void;
}) {
  const [form, setForm] = useState<CreateFormState>(getCreateFormDefaults());
  const [formError, setFormError] = useState<string | null>(null);
  const isDirty = Object.values(form).some(Boolean) || form.type !== 'ACCESS';
  const { confirmDiscard } = useUnsavedChanges(isDirty);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!form.requesterName.trim() || !form.subjectName.trim()) {
      setFormError('Ingresa solicitante y titular.');
      return;
    }

    if (!emailLooksValid(form.requesterEmail)) {
      setFormError('Ingresa un email valido para el solicitante.');
      return;
    }

    if (form.subjectEmail.trim() && !emailLooksValid(form.subjectEmail)) {
      setFormError('Ingresa un email valido para el titular.');
      return;
    }

    if (form.dueAt && form.receivedAt && form.dueAt < form.receivedAt) {
      setFormError('El vencimiento operativo no puede ser anterior a la recepcion.');
      return;
    }

    onSubmit({
      customerId: form.customerId === 'NONE' ? null : form.customerId,
      description: toNullableString(form.description),
      dueAt: form.dueAt ? dateTimeInputToIso(form.dueAt) : null,
      internalNotes: toNullableString(form.internalNotes),
      receivedAt: form.receivedAt ? dateTimeInputToIso(form.receivedAt) : null,
      requesterEmail: form.requesterEmail.trim().toLowerCase(),
      requesterName: form.requesterName.trim(),
      requesterPhone: toNullableString(form.requesterPhone),
      subjectEmail: toNullableString(form.subjectEmail)?.toLowerCase() ?? null,
      subjectName: form.subjectName.trim(),
      subjectPhone: toNullableString(form.subjectPhone),
      type: form.type,
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="sensitive-note">
        <FileText size={18} aria-hidden="true" />
        <span>
          No ingreses documentos de identidad ni adjuntos. Este registro no
          exporta, bloquea, suprime, anonimiza ni envia emails.
        </span>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-create-type">Tipo</label>
          <select
            id="privacy-create-type"
            value={form.type}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                type: event.target.value as PrivacyRequestType,
              }))
            }
          >
            {privacyRequestTypes.map((type) => (
              <option key={type} value={type}>
                {privacyRequestTypeLabels[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="privacy-create-customer">Cliente vinculado</label>
          <select
            id="privacy-create-customer"
            value={form.customerId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                customerId: event.target.value,
              }))
            }
          >
            <option value="NONE">Sin vincular</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {getCustomerName(customer)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-create-requester-name">Solicitante</label>
          <input
            id="privacy-create-requester-name"
            value={form.requesterName}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                requesterName: event.target.value,
              }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="privacy-create-requester-email">
            Email solicitante
          </label>
          <input
            id="privacy-create-requester-email"
            type="email"
            value={form.requesterEmail}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                requesterEmail: event.target.value,
              }))
            }
          />
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-create-requester-phone">
            Telefono solicitante
          </label>
          <input
            id="privacy-create-requester-phone"
            value={form.requesterPhone}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                requesterPhone: event.target.value,
              }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="privacy-create-subject-name">Titular</label>
          <input
            id="privacy-create-subject-name"
            value={form.subjectName}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                subjectName: event.target.value,
              }))
            }
          />
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-create-subject-email">Email titular</label>
          <input
            id="privacy-create-subject-email"
            type="email"
            value={form.subjectEmail}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                subjectEmail: event.target.value,
              }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="privacy-create-subject-phone">Telefono titular</label>
          <input
            id="privacy-create-subject-phone"
            value={form.subjectPhone}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                subjectPhone: event.target.value,
              }))
            }
          />
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="privacy-create-received-at">Recepcion</label>
          <input
            id="privacy-create-received-at"
            type="datetime-local"
            value={form.receivedAt}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                receivedAt: event.target.value,
              }))
            }
          />
        </div>

        <div className="field">
          <label htmlFor="privacy-create-due-at">Vencimiento operativo</label>
          <input
            id="privacy-create-due-at"
            type="datetime-local"
            value={form.dueAt}
            onChange={(event) =>
              setForm((current) => ({ ...current, dueAt: event.target.value }))
            }
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="privacy-create-description">Descripcion</label>
        <textarea
          id="privacy-create-description"
          rows={4}
          value={form.description}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              description: event.target.value,
            }))
          }
        />
      </div>

      <div className="field">
        <label htmlFor="privacy-create-internal-notes">Notas internas</label>
        <textarea
          id="privacy-create-internal-notes"
          rows={4}
          value={form.internalNotes}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              internalNotes: event.target.value,
            }))
          }
        />
      </div>

      {formError ? <p className="form-alert">{formError}</p> : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo crear la solicitud." />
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
            <Plus size={17} aria-hidden="true" />
          )}
          Crear
        </button>
      </div>
    </form>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="work-session-info-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getCreateFormDefaults(): CreateFormState {
  return {
    customerId: 'NONE',
    description: '',
    dueAt: '',
    internalNotes: '',
    receivedAt: '',
    requesterEmail: '',
    requesterName: '',
    requesterPhone: '',
    subjectEmail: '',
    subjectName: '',
    subjectPhone: '',
    type: 'ACCESS',
  };
}

function getUpdateFormDefaults(request: PrivacyRequest): UpdateFormState {
  return {
    dueAt: toDateTimeInputValue(request.dueAt),
    internalNotes: request.internalNotes ?? '',
    resolutionSummary: request.resolutionSummary ?? '',
    status: request.status,
  };
}

function getCustomerName(customer: Customer) {
  return `${customer.firstName} ${customer.lastName}`.trim();
}

function summarizePrivacyRequests(requests: PrivacyRequest[]) {
  const summary = privacyRequestStatuses.reduce(
    (current, status) => ({
      ...current,
      [status]: 0,
    }),
    {} as Record<PrivacyRequestStatus, number>,
  );

  for (const request of requests) {
    summary[request.status] += 1;
  }

  return summary;
}

function emailLooksValid(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

async function invalidatePrivacyRequests(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['privacy-requests'] }),
    queryClient.invalidateQueries({ queryKey: ['privacy-request'] }),
  ]);
}

async function invalidatePrivacyDataActions(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['privacy-requests'] }),
    queryClient.invalidateQueries({ queryKey: ['privacy-request'] }),
    queryClient.invalidateQueries({ queryKey: ['customers'] }),
    queryClient.invalidateQueries({ queryKey: ['tutors'] }),
  ]);
}

function updateCustomerPrivacyCache(
  queryClient: ReturnType<typeof useQueryClient>,
  customerId: string,
  privacyStatus: TutorPrivacyStatus,
) {
  queryClient.setQueriesData<Customer[]>(
    { queryKey: ['customers'] },
    (customers) =>
      customers?.map((customer) => {
        if (customer.id !== customerId) {
          return customer;
        }

        const privacyFields =
          privacyStatus === 'ANONYMIZED'
            ? {
                address: null,
                email: null,
                firstName: 'Cliente',
                lastName: 'Anonimizado',
                notes: null,
                phone: 'Anonimizado',
              }
            : {};

        return {
          ...customer,
          ...privacyFields,
          privacyActionSourceRequestId: customer.privacyActionSourceRequestId,
          privacyAnonymizedAt:
            privacyStatus === 'ANONYMIZED'
              ? new Date().toISOString()
              : customer.privacyAnonymizedAt,
          privacyBlockedAt:
            privacyStatus === 'BLOCKED'
              ? new Date().toISOString()
              : customer.privacyBlockedAt,
          privacyStatus,
        };
      }),
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
