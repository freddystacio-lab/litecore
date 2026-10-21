import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Barcode,
  Ban,
  CheckCircle2,
  Download,
  FileClock,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  acceptQuote,
  cancelQuote,
  createSaleFromQuote,
  createQuickQuote,
  createQuote,
  generateQuoteDocument,
  getGeneratedDocumentFileBlob,
  getQuote,
  listQuoteDocuments,
  listPets,
  listProducts,
  listQuotes,
  listServices,
  listTutors,
  listWorkSessions,
  rejectQuote,
  sendQuote,
  updateQuote,
  type Pet,
  type GeneratedDocument,
  type Product,
  type ProductUnitOfMeasure,
  type QuoteDetail,
  type QuoteInput,
  type QuoteItemInput,
  type QuoteStatus,
  type Service,
  type Tutor,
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

const quoteStatusLabels: Record<QuoteStatus, string> = {
  ACCEPTED: 'Aceptada',
  CANCELLED: 'Cancelada',
  CONVERTED: 'Convertida',
  DRAFT: 'Borrador',
  EXPIRED: 'Vencida',
  REJECTED: 'Rechazada',
  SENT: 'Enviada',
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

type QuoteDialogState =
  | {
      mode: 'quick' | 'standard';
    }
  | {
      mode: 'edit';
      quote: QuoteDetail;
    };

type QuoteLineDraft = {
  description: string;
  id: string;
  itemType: 'MANUAL' | 'PRODUCT' | 'SERVICE';
  productId: string;
  productSearch: string;
  quantity: string;
  serviceId: string;
  unitPrice: string;
};

type QuoteFormState = {
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  discount: string;
  notes: string;
  petId: string;
  subjectName: string;
  terms: string;
  tutorId: string;
  validUntil: string;
  workSessionId: string;
};

export function QuotesPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { labels, settingsQuery } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const dialog = useDialogPresence<QuoteDialogState>();
  const dialogState = dialog.value;

  const quotesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () =>
      listQuotes(token!, {
        search,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      }),
    queryKey: ['quotes', statusFilter, search],
  });

  const selectedQuoteQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => getQuote(token!, selectedId!),
    queryKey: ['quote', selectedId],
  });

  const quoteDocumentsQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => listQuoteDocuments(token!, selectedId!),
    queryKey: ['quote-documents', selectedId],
  });

  const tutorsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listTutors(token!),
    queryKey: ['tutors', 'quote-lookup'],
  });

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'quote-lookup'],
  });

  const servicesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listServices(token!),
    queryKey: ['services', 'quote-lookup'],
  });

  const productsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProducts(token!, { active: true }),
    queryKey: ['products', 'quote-lookup', 'active'],
  });

  const workSessionsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listWorkSessions(token!),
    queryKey: ['work-sessions', 'quote-lookup'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: QuoteInput) => {
      if (dialogState?.mode === 'edit') {
        return updateQuote(token!, dialogState.quote.id, input);
      }

      if (dialogState?.mode === 'quick') {
        return createQuickQuote(token!, input);
      }

      return createQuote(token!, input);
    },
    onSuccess: async (quote) => {
      dialog.close();
      setSelectedId(quote.id);
      await invalidateQuotes(queryClient, quote.id);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: async (input: { quote: QuoteDetail; transition: QuoteTransition }) => {
      if (input.transition === 'send') {
        return sendQuote(token!, input.quote.id);
      }
      if (input.transition === 'accept') {
        return acceptQuote(token!, input.quote.id);
      }
      if (input.transition === 'reject') {
        return rejectQuote(token!, input.quote.id);
      }
      return cancelQuote(token!, input.quote.id);
    },
    onSuccess: async (quote) => {
      setSelectedId(quote.id);
      await invalidateQuotes(queryClient, quote.id);
    },
  });

  const generateDocumentMutation = useMutation({
    mutationFn: (quote: QuoteDetail) => generateQuoteDocument(token!, quote.id),
    onSuccess: async (document, quote) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['quote-documents', quote.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['activity', 'QUOTE', quote.id],
        }),
      ]);
      setDownloadError(null);
      return document;
    },
  });

  const createSaleMutation = useMutation({
    mutationFn: (quote: QuoteDetail) => createSaleFromQuote(token!, quote.id),
    onSuccess: async (sale, quote) => {
      setSelectedId(quote.id);
      await Promise.all([
        invalidateQuotes(queryClient, quote.id),
        queryClient.invalidateQueries({ queryKey: ['sales'] }),
        queryClient.invalidateQueries({ queryKey: ['sale', sale.id] }),
      ]);
      navigate('/sales');
    },
  });

  useRedirectOnUnauthorized(quotesQuery.error);
  useRedirectOnUnauthorized(selectedQuoteQuery.error);
  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(servicesQuery.error);
  useRedirectOnUnauthorized(productsQuery.error);
  useRedirectOnUnauthorized(workSessionsQuery.error);
  useRedirectOnUnauthorized(quoteDocumentsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);
  useRedirectOnUnauthorized(transitionMutation.error);
  useRedirectOnUnauthorized(generateDocumentMutation.error);
  useRedirectOnUnauthorized(createSaleMutation.error);

  async function downloadQuoteDocument(document: GeneratedDocument) {
    setDownloadError(null);
    setDownloadingDocumentId(document.id);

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
      setDownloadingDocumentId(null);
    }
  }

  const quotes = quotesQuery.data ?? [];
  const selectedQuote = selectedQuoteQuery.data;
  const tutors = tutorsQuery.data ?? [];
  const pets = petsQuery.data ?? [];
  const services = servicesQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const workSessions = workSessionsQuery.data ?? [];
  const currencyCode =
    selectedQuote?.currencyCode ??
    settingsQuery.data?.localization.currencyCode ??
    'CLP';

  useEffect(() => {
    if (!selectedId && quotes.length > 0) {
      setSelectedId(quotes[0].id);
    }
  }, [quotes, selectedId]);

  useEffect(() => {
    if (
      selectedId &&
      !quotesQuery.isFetching &&
      quotes.length > 0 &&
      !quotes.some((quote) => quote.id === selectedId)
    ) {
      setSelectedId(quotes[0].id);
    }
  }, [quotes, quotesQuery.isFetching, selectedId]);

  const isRefreshing =
    quotesQuery.isFetching ||
    selectedQuoteQuery.isFetching ||
    tutorsQuery.isFetching ||
    petsQuery.isFetching ||
    servicesQuery.isFetching ||
    productsQuery.isFetching ||
    workSessionsQuery.isFetching ||
    quoteDocumentsQuery.isFetching;

  return (
    <div className="resource-page quotes-page">
      <section className="page-heading">
        <div>
          <p>Gestion comercial</p>
          <h1>Cotizaciones</h1>
        </div>
        <div className="page-heading__actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              saveMutation.reset();
              dialog.open({ mode: 'quick' });
            }}
          >
            <FileClock size={17} aria-hidden="true" />
            Cotizacion rapida
          </button>
          <button
            className="button button--primary"
            type="button"
            onClick={() => {
              saveMutation.reset();
              dialog.open({ mode: 'standard' });
            }}
          >
            <Plus size={17} aria-hidden="true" />
            Nueva cotizacion
          </button>
        </div>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{quotes.length}</strong>
            <span>cotizaciones visibles</span>
          </div>

          <label className="toolbar-select">
            Estado
            <select
              value={statusFilter}
              onChange={(event) => {
                setSelectedId(null);
                setStatusFilter(event.target.value as QuoteStatus | 'ALL');
              }}
            >
              <option value="ALL">Todos</option>
              {Object.entries(quoteStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="search-field">
            <span className="sr-only">Buscar cotizacion</span>
            <input
              placeholder="Buscar numero, cliente o mascota"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => {
              void quotesQuery.refetch();
              if (selectedId) {
                void selectedQuoteQuery.refetch();
                void quoteDocumentsQuery.refetch();
              }
              void tutorsQuery.refetch();
              void petsQuery.refetch();
              void servicesQuery.refetch();
              void productsQuery.refetch();
              void workSessionsQuery.refetch();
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

        {quotesQuery.isLoading ? (
          <LoadingState label="Cargando cotizaciones" />
        ) : quotesQuery.isError ? (
          <ErrorState
            error={quotesQuery.error}
            fallback="No se pudieron cargar las cotizaciones."
          />
        ) : quotes.length === 0 ? (
          <EmptyState
            title="Todavia no hay cotizaciones"
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => dialog.open({ mode: 'quick' })}
              >
                <FileClock size={17} aria-hidden="true" />
                Crear cotizacion rapida
              </button>
            }
          >
            Crea una cotizacion rapida con item manual o una formal asociada a
            tutor, mascota o atencion.
          </EmptyState>
        ) : (
          <div className="quote-workspace">
            <QuoteList
              quotes={quotes}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />

            <div className="quote-detail-panel">
              {selectedQuoteQuery.isLoading ? (
                <LoadingState label="Cargando detalle" />
              ) : selectedQuoteQuery.isError ? (
                <ErrorState
                  error={selectedQuoteQuery.error}
                  fallback="No se pudo cargar el detalle de la cotizacion."
                  onRetry={() => void selectedQuoteQuery.refetch()}
                />
              ) : selectedQuote ? (
                <QuoteDetailView
                  currencyCode={currencyCode}
                  error={transitionMutation.error}
                  createSaleError={createSaleMutation.error}
                  documentError={generateDocumentMutation.error ?? downloadError}
                  documents={quoteDocumentsQuery.data ?? []}
                  isDocumentLoading={quoteDocumentsQuery.isLoading}
                  isDocumentRefreshing={quoteDocumentsQuery.isFetching}
                  isGeneratingDocument={generateDocumentMutation.isPending}
                  isCreatingSale={createSaleMutation.isPending}
                  isTransitioning={transitionMutation.isPending}
                  downloadingDocumentId={downloadingDocumentId}
                  quote={selectedQuote}
                  onDownloadDocument={(document) =>
                    void downloadQuoteDocument(document)
                  }
                  onEdit={() => {
                    saveMutation.reset();
                    dialog.open({ mode: 'edit', quote: selectedQuote });
                  }}
                  onTransition={(transition) =>
                    transitionMutation.mutate({
                      quote: selectedQuote,
                      transition,
                    })
                  }
                  onGenerateDocument={() =>
                    generateDocumentMutation.mutate(selectedQuote)
                  }
                  onCreateSale={() => createSaleMutation.mutate(selectedQuote)}
                />
              ) : (
                <EmptyState title="Selecciona una cotizacion">
                  El detalle comercial aparecera aqui.
                </EmptyState>
              )}
            </div>
          </div>
        )}
      </section>

      {dialogState ? (
        <ResourceDialog
          title={
            dialogState.mode === 'edit'
              ? `Editar ${dialogState.quote.number}`
              : dialogState.mode === 'quick'
                ? 'Cotizacion rapida'
                : 'Nueva cotizacion'
          }
          subtitle="Servicios, productos y manuales se guardan como snapshots historicos."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <QuoteForm
            canEditDiscount={auth.session?.user.role === 'ADMIN'}
            error={saveMutation.error}
            initialQuote={dialogState.mode === 'edit' ? dialogState.quote : undefined}
            isSaving={saveMutation.isPending}
            labels={labels}
            mode={dialogState.mode}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
            pets={pets}
            products={products}
            services={services}
            tutors={tutors}
            workSessions={workSessions}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

type QuoteTransition = 'accept' | 'cancel' | 'reject' | 'send';

function QuoteList({
  onSelect,
  quotes,
  selectedId,
}: {
  onSelect: (id: string) => void;
  quotes: Array<{
    customerNameSnapshot: string | null;
    id: string;
    itemCount: number;
    number: string;
    status: QuoteStatus;
    subjectNameSnapshot: string | null;
    totalCents: number;
    currencyCode: string;
  }>;
  selectedId: string | null;
}) {
  return (
    <div className="quote-list" role="list">
      {quotes.map((quote) => (
        <button
          key={quote.id}
          className={`quote-list-item ${
            selectedId === quote.id ? 'quote-list-item--active' : ''
          }`}
          type="button"
          onClick={() => onSelect(quote.id)}
        >
          <span className={`status-chip status-chip--${quote.status.toLowerCase()}`}>
            {quoteStatusLabels[quote.status]}
          </span>
          <strong>{quote.number}</strong>
          <small>{quote.customerNameSnapshot ?? 'Cliente sin asociar'}</small>
          <small>{quote.subjectNameSnapshot ?? 'Sin mascota/sujeto'}</small>
          <span>
            {quote.itemCount} items -{' '}
            {formatMoney(quote.totalCents, quote.currencyCode)}
          </span>
        </button>
      ))}
    </div>
  );
}

function QuoteDetailView({
  currencyCode,
  createSaleError,
  documentError,
  documents,
  downloadingDocumentId,
  error,
  isDocumentLoading,
  isDocumentRefreshing,
  isCreatingSale,
  isGeneratingDocument,
  isTransitioning,
  onDownloadDocument,
  onCreateSale,
  onEdit,
  onGenerateDocument,
  onTransition,
  quote,
}: {
  currencyCode: string;
  createSaleError: unknown;
  documentError: unknown;
  documents: GeneratedDocument[];
  downloadingDocumentId: string | null;
  error: unknown;
  isDocumentLoading: boolean;
  isDocumentRefreshing: boolean;
  isCreatingSale: boolean;
  isGeneratingDocument: boolean;
  isTransitioning: boolean;
  onDownloadDocument: (document: GeneratedDocument) => void;
  onCreateSale: () => void;
  onEdit: () => void;
  onGenerateDocument: () => void;
  onTransition: (transition: QuoteTransition) => void;
  quote: QuoteDetail;
}) {
  const isDraft = quote.status === 'DRAFT';
  const isSent = quote.status === 'SENT';
  const canCreateSale = quote.status === 'ACCEPTED';

  return (
    <article className="quote-detail">
      <header className="quote-detail__header">
        <div>
          <span className={`status-chip status-chip--${quote.status.toLowerCase()}`}>
            {quoteStatusLabels[quote.status]}
          </span>
          <h2>{quote.number}</h2>
          <p>
            {quote.creationMode === 'QUICK' ? 'Rapida' : 'Formal'} - Emitida{' '}
            {formatDateTime(quote.issuedAt)}
          </p>
        </div>
        <div className="quote-detail__actions">
          <ActivityTimeline
            entityId={quote.id}
            entityLabel="Cotizacion"
            entityType="QUOTE"
            labels={{
              appointment: 'Cita',
              clinicalRecord: 'Ficha clinica',
              pet: 'Mascota',
              reminder: 'Recordatorio',
              service: 'Servicio',
              tutor: 'Tutor',
            }}
            subject={quote.number}
          />
          {isDraft ? (
            <button className="button button--secondary" type="button" onClick={onEdit}>
              <Pencil size={17} aria-hidden="true" />
              Editar
            </button>
          ) : null}
        </div>
      </header>

      <div className="quote-meta-grid">
        <InfoTile label="Cliente" value={quote.customerNameSnapshot ?? 'No informado'} />
        <InfoTile label="Mascota/sujeto" value={quote.subjectNameSnapshot ?? 'No informado'} />
        <InfoTile label="Profesional" value={quote.professionalNameSnapshot} />
        <InfoTile label="Vigencia" value={quote.validUntil ? formatDateTime(quote.validUntil) : 'No definida'} />
      </div>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Items</h3>
            <p>Snapshots guardados para esta cotizacion.</p>
          </div>
          <strong>{formatMoney(quote.totalCents, currencyCode)}</strong>
        </div>

        <div className="quote-items">
          {quote.items.map((item) => (
            <div className="quote-item-row" key={item.id}>
              <div>
                <strong>{item.description}</strong>
                <small>{getQuoteItemTypeLabel(item)}</small>
                {item.itemType === 'PRODUCT' ? (
                  <small>
                    {[
                      item.productInternalCodeSnapshot,
                      item.productBarcodeSnapshot,
                      item.productUnitOfMeasureSnapshot
                        ? productUnitLabels[item.productUnitOfMeasureSnapshot]
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' - ') || 'Producto catalogado'}
                  </small>
                ) : null}
              </div>
              <span>{formatQuantity(item.quantity)}</span>
              <span>{formatMoney(item.unitPriceCents, currencyCode)}</span>
              <strong>{formatMoney(item.lineTotalCents, currencyCode)}</strong>
            </div>
          ))}
        </div>

        <div className="quote-total-box">
          <span>Subtotal</span>
          <strong>{formatMoney(quote.subtotalCents, currencyCode)}</strong>
          {quote.discountCents > 0 ? (
            <>
              <span>Descuento</span>
              <strong>{formatMoney(-quote.discountCents, currencyCode)}</strong>
            </>
          ) : null}
          <span>Total</span>
          <strong>{formatMoney(quote.totalCents, currencyCode)}</strong>
        </div>
      </section>

      <section className="quote-section">
        <h3>Observaciones y terminos</h3>
        <p>{optionalText(quote.notes)}</p>
        <p>{optionalText(quote.terms)}</p>
      </section>

      <section className="quote-section quote-documents-section">
        <div className="quote-section__heading">
          <div>
            <h3>Documentos</h3>
            <p>Cotizacion no tributaria. No valida como boleta, factura ni comprobante de pago.</p>
          </div>
          <button
            className="button button--secondary"
            type="button"
            disabled={isGeneratingDocument}
            onClick={onGenerateDocument}
          >
            {isGeneratingDocument ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <FileText size={17} aria-hidden="true" />
            )}
            Generar PDF
          </button>
        </div>

        {isDocumentLoading ? (
          <LoadingState label="Cargando documentos" />
        ) : documents.length === 0 ? (
          <div className="permission-note">
            <FileClock size={17} aria-hidden="true" />
            <span>Aun no hay PDFs generados para esta cotizacion.</span>
          </div>
        ) : (
          <div className="document-list quote-document-list">
            {documents.map((document) => (
              <article className="document-list-item" key={document.id}>
                <span className="document-list-item__icon">
                  <FileText size={19} aria-hidden="true" />
                </span>
                <div>
                  <strong>{document.attachment.fileName}</strong>
                  <span>
                    {document.createdBy.name} - {formatDateTime(document.createdAt)}
                  </span>
                  <small>{formatBytes(document.attachment.sizeBytes)}</small>
                </div>
                <button
                  className="button button--secondary"
                  type="button"
                  disabled={downloadingDocumentId === document.id}
                  onClick={() => onDownloadDocument(document)}
                >
                  {downloadingDocumentId === document.id ? (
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

        {isDocumentRefreshing && !isDocumentLoading ? (
          <small className="muted-inline">Actualizando documentos...</small>
        ) : null}

        {documentError ? (
          <FormAlert
            error={documentError}
            fallback="No se pudo gestionar el PDF de la cotizacion."
          />
        ) : null}
      </section>

      {error ? (
        <FormAlert error={error} fallback="No se pudo cambiar el estado." />
      ) : null}

      {createSaleError ? (
        <FormAlert error={createSaleError} fallback="No se pudo crear la venta." />
      ) : null}

      <footer className="quote-transition-bar">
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

        {isDraft ? (
          <>
            <button
              className="button button--primary"
              type="button"
              disabled={isTransitioning || quote.itemCount === 0}
              onClick={() => onTransition('send')}
            >
              {isTransitioning ? (
                <Loader2 className="spin" size={17} aria-hidden="true" />
              ) : (
                <Send size={17} aria-hidden="true" />
              )}
              Enviar
            </button>
            <button
              className="button button--danger"
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition('cancel')}
            >
              <Ban size={17} aria-hidden="true" />
              Cancelar
            </button>
          </>
        ) : null}

        {isSent ? (
          <>
            <button
              className="button button--primary"
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition('accept')}
            >
              <CheckCircle2 size={17} aria-hidden="true" />
              Aceptar
            </button>
            <button
              className="button button--secondary"
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition('reject')}
            >
              <XCircle size={17} aria-hidden="true" />
              Rechazar
            </button>
            <button
              className="button button--danger"
              type="button"
              disabled={isTransitioning}
              onClick={() => onTransition('cancel')}
            >
              <Ban size={17} aria-hidden="true" />
              Cancelar
            </button>
          </>
        ) : null}

        {!isDraft && !isSent ? (
          <div className="permission-note">
            <FileClock size={17} aria-hidden="true" />
            <span>Estado terminal para el MVP. La edicion normal queda bloqueada.</span>
          </div>
        ) : null}
      </footer>
    </article>
  );
}

function QuoteForm({
  canEditDiscount,
  error,
  initialQuote,
  isSaving,
  labels,
  mode,
  onCancel,
  onSubmit,
  pets,
  products,
  services,
  tutors,
  workSessions,
}: {
  canEditDiscount: boolean;
  error: unknown;
  initialQuote?: QuoteDetail;
  isSaving: boolean;
  labels: {
    pet: string;
    tutor: string;
  };
  mode: QuoteDialogState['mode'];
  onCancel: () => void;
  onSubmit: (input: QuoteInput) => void;
  pets: Pet[];
  products: Product[];
  services: Service[];
  tutors: Tutor[];
  workSessions: WorkSessionSummary[];
}) {
  const [form, setForm] = useState<QuoteFormState>(() =>
    getQuoteFormDefaults(initialQuote),
  );
  const [items, setItems] = useState<QuoteLineDraft[]>(() =>
    getQuoteItemDefaults(initialQuote),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const isDirty = true;
  const { confirmDiscard } = useUnsavedChanges(isDirty);
  const activeServices = services.filter((service) => service.active);
  const activeProducts = products.filter((product) => product.active);
  const petOptions = useMemo(
    () =>
      pets.map((pet) => ({
        ...pet,
        tutor: tutors.find((tutor) => tutor.id === pet.tutorId),
      })),
    [pets, tutors],
  );
  const totalPreview = items.reduce(
    (sum, item) => sum + previewLineTotal(item, services, products),
    0,
  );
  const discountPreviewCents = parseDiscountCents(form.discount) ?? 0;

  useEffect(() => {
    setForm(getQuoteFormDefaults(initialQuote));
    setItems(getQuoteItemDefaults(initialQuote));
  }, [initialQuote]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (items.length === 0) {
      setFormError('Agrega al menos un item.');
      return;
    }

    const parsedItems = toQuoteItemInputs(items, services, products);
    if (!parsedItems) {
      setFormError('Revisa servicios, descripciones, cantidades y precios.');
      return;
    }

    const discountCents = parseDiscountCents(form.discount);
    if (canEditDiscount && discountCents === null) {
      setFormError('El descuento debe ser un monto igual o mayor que cero.');
      return;
    }

    if (canEditDiscount && (discountCents ?? 0) > totalPreview) {
      setFormError('El descuento no puede superar el subtotal.');
      return;
    }

    onSubmit({
      customerEmail: toNullableString(form.customerEmail),
      customerName: toNullableString(form.customerName),
      customerPhone: toNullableString(form.customerPhone),
      // Only ADMIN sends a discount; STAFF keeps the stored value.
      discountCents: canEditDiscount ? (discountCents ?? 0) : undefined,
      items: parsedItems,
      notes: toNullableString(form.notes),
      petId: form.petId || undefined,
      subjectName: toNullableString(form.subjectName),
      terms: toNullableString(form.terms),
      tutorId: form.tutorId || undefined,
      validUntil: form.validUntil ? new Date(form.validUntil).toISOString() : undefined,
      workSessionId: form.workSessionId || undefined,
    });
  }

  return (
    <form className="resource-form quote-form" onSubmit={submit}>
      {mode === 'quick' ? (
        <div className="sensitive-note">
          <FileClock size={18} aria-hidden="true" />
          <span>
            La cotizacion rapida se guarda como la misma entidad formal, en estado
            borrador.
          </span>
        </div>
      ) : null}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="quote-tutor">{labels.tutor}</label>
          <select
            id="quote-tutor"
            value={form.tutorId}
            onChange={(event) =>
              setForm((current) => ({ ...current, tutorId: event.target.value }))
            }
          >
            <option value="">Sin asociar</option>
            {tutors.map((tutor) => (
              <option key={tutor.id} value={tutor.id}>
                {getTutorName(tutor)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="quote-pet">{labels.pet}</label>
          <select
            id="quote-pet"
            value={form.petId}
            onChange={(event) => {
              const pet = pets.find((item) => item.id === event.target.value);
              setForm((current) => ({
                ...current,
                petId: event.target.value,
                tutorId: pet?.tutorId ?? current.tutorId,
              }));
            }}
          >
            <option value="">Sin asociar</option>
            {petOptions.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name} - {pet.tutor ? getTutorName(pet.tutor) : 'Tutor no encontrado'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="quote-work-session">Atencion relacionada</label>
          <select
            id="quote-work-session"
            value={form.workSessionId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                workSessionId: event.target.value,
              }))
            }
          >
            <option value="">Sin asociar</option>
            {workSessions.map((workSession) => (
              <option key={workSession.id} value={workSession.id}>
                {workSession.petNameSnapshot} - {formatDateTime(workSession.startedAt)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="quote-valid-until">Valida hasta</label>
          <input
            id="quote-valid-until"
            type="date"
            value={form.validUntil}
            onChange={(event) =>
              setForm((current) => ({ ...current, validUntil: event.target.value }))
            }
          />
        </div>
      </div>

      <div className="form-grid form-grid--three">
        <TextInput id="quote-customer-name" label="Cliente snapshot" name="customerName" state={form} setState={setForm} />
        <TextInput id="quote-customer-phone" label="Telefono snapshot" name="customerPhone" state={form} setState={setForm} />
        <TextInput id="quote-customer-email" label="Email snapshot" name="customerEmail" state={form} setState={setForm} />
      </div>

      <TextInput id="quote-subject-name" label="Mascota/sujeto snapshot" name="subjectName" state={form} setState={setForm} />

      <section className="quote-form-items">
        <div className="quote-section__heading">
          <div>
            <h3>Items</h3>
            <p>El backend recalcula los totales al guardar.</p>
          </div>
          <strong>{formatMoney(totalPreview, 'CLP')}</strong>
        </div>

        <div className="sensitive-note">
          <Barcode size={18} aria-hidden="true" />
          <span>
            Los productos cotizados muestran stock disponible solo como dato
            informativo; no descuentan ni reservan inventario.
          </span>
        </div>

        <div className="quote-line-editor">
          {items.map((item, index) => (
            <QuoteLineEditor
              key={item.id}
              index={index}
              item={item}
              products={activeProducts}
              services={activeServices}
              onChange={(nextItem) =>
                setItems((current) =>
                  current.map((candidate) =>
                    candidate.id === item.id ? nextItem : candidate,
                  ),
                )
              }
              onRemove={() =>
                setItems((current) =>
                  current.filter((candidate) => candidate.id !== item.id),
                )
              }
            />
          ))}
        </div>

        <div className="quote-line-actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => setItems((current) => [...current, newServiceLine(activeServices)])}
          >
            <Plus size={17} aria-hidden="true" />
            Agregar servicio
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => setItems((current) => [...current, newManualLine()])}
          >
            <Plus size={17} aria-hidden="true" />
            Agregar manual
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => setItems((current) => [...current, newProductLine(activeProducts)])}
          >
            <Plus size={17} aria-hidden="true" />
            Agregar producto
          </button>
        </div>
      </section>

      <section className="quote-form-totals">
        <div className="field">
          <label htmlFor="quote-discount">Descuento (monto fijo)</label>
          <input
            id="quote-discount"
            inputMode="decimal"
            min="0"
            step="0.01"
            type="number"
            disabled={!canEditDiscount}
            aria-describedby="quote-discount-hint"
            value={form.discount}
            onChange={(event) =>
              setForm((current) => ({ ...current, discount: event.target.value }))
            }
          />
          <small id="quote-discount-hint">
            {canEditDiscount
              ? 'No puede superar el subtotal.'
              : 'Solo un administrador puede aplicar o cambiar el descuento.'}
          </small>
        </div>
        <div className="quote-total-box">
          <span>Subtotal</span>
          <strong>{formatMoney(totalPreview, 'CLP')}</strong>
          <span>Descuento</span>
          <strong>{formatMoney(-discountPreviewCents, 'CLP')}</strong>
          <span>Total</span>
          <strong>{formatMoney(totalPreview - discountPreviewCents, 'CLP')}</strong>
        </div>
      </section>

      <div className="form-grid form-grid--two">
        <TextareaInput id="quote-notes" label="Observaciones" name="notes" state={form} setState={setForm} />
        <TextareaInput id="quote-terms" label="Terminos" name="terms" state={form} setState={setForm} />
      </div>

      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar la cotizacion." />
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

function QuoteLineEditor({
  index,
  item,
  onChange,
  onRemove,
  products,
  services,
}: {
  index: number;
  item: QuoteLineDraft;
  onChange: (item: QuoteLineDraft) => void;
  onRemove: () => void;
  products: Product[];
  services: Service[];
}) {
  const selectedService = services.find((service) => service.id === item.serviceId);
  const selectedProduct = products.find((product) => product.id === item.productId);
  const filteredProducts = filterProducts(products, item.productSearch);

  return (
    <div className="quote-line-row">
      <div className="field">
        <label htmlFor={`quote-item-type-${item.id}`}>Tipo</label>
        <select
          id={`quote-item-type-${item.id}`}
          value={item.itemType}
          onChange={(event) =>
            onChange(
              event.target.value === 'SERVICE'
                ? newServiceLine(services, item.id)
                : event.target.value === 'PRODUCT'
                  ? newProductLine(products, item.id)
                  : newManualLine(item.id),
            )
          }
        >
          <option value="SERVICE">Servicio</option>
          <option value="PRODUCT">Producto</option>
          <option value="MANUAL">Manual</option>
        </select>
      </div>

      {item.itemType === 'SERVICE' ? (
        <div className="field quote-line-row__wide">
          <label htmlFor={`quote-service-${item.id}`}>Servicio</label>
          <select
            id={`quote-service-${item.id}`}
            value={item.serviceId}
            onChange={(event) =>
              onChange({ ...item, serviceId: event.target.value })
            }
          >
            <option value="">Seleccionar servicio</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>
      ) : item.itemType === 'PRODUCT' ? (
        <div className="field quote-line-row__wide">
          <label htmlFor={`quote-product-search-${item.id}`}>Producto</label>
          <input
            id={`quote-product-search-${item.id}`}
            list={`quote-products-${item.id}`}
            placeholder="Buscar nombre, codigo o barcode"
            value={item.productSearch}
            onChange={(event) => {
              const nextSearch = event.target.value;
              const matchedProduct = products.find(
                (product) =>
                  nextSearch === getProductSearchLabel(product) ||
                  nextSearch === product.name ||
                  nextSearch === product.internalCode ||
                  nextSearch === product.barcode,
              );
              onChange({
                ...item,
                productId: matchedProduct?.id ?? item.productId,
                productSearch: nextSearch,
              });
            }}
          />
          <datalist id={`quote-products-${item.id}`}>
            {filteredProducts.map((product) => (
              <option key={product.id} value={getProductSearchLabel(product)} />
            ))}
          </datalist>
          <select
            aria-label="Seleccionar producto"
            value={item.productId}
            onChange={(event) => {
              const product = products.find(
                (candidate) => candidate.id === event.target.value,
              );
              onChange({
                ...item,
                productId: event.target.value,
                productSearch: product ? getProductSearchLabel(product) : '',
              });
            }}
          >
            <option value="">Seleccionar producto</option>
            {filteredProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {getProductSearchLabel(product)}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="field quote-line-row__wide">
          <label htmlFor={`quote-description-${item.id}`}>Descripcion</label>
          <input
            id={`quote-description-${item.id}`}
            value={item.description}
            onChange={(event) =>
              onChange({ ...item, description: event.target.value })
            }
          />
        </div>
      )}

      <div className="field">
        <label htmlFor={`quote-quantity-${item.id}`}>Cantidad</label>
        <input
          id={`quote-quantity-${item.id}`}
          inputMode="decimal"
          min="0.001"
          step="0.001"
          type="number"
          value={item.quantity}
          onChange={(event) => onChange({ ...item, quantity: event.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor={`quote-price-${item.id}`}>Precio</label>
        <input
          id={`quote-price-${item.id}`}
          disabled={item.itemType !== 'MANUAL'}
          inputMode="decimal"
          min="0"
          step="0.01"
          type="number"
          value={
            item.itemType === 'SERVICE'
              ? selectedService?.priceCents
                ? String(selectedService.priceCents / 100)
                : '0'
              : item.itemType === 'PRODUCT'
                ? String((selectedProduct?.salePriceCents ?? 0) / 100)
              : item.unitPrice
          }
          onChange={(event) => onChange({ ...item, unitPrice: event.target.value })}
        />
      </div>

      <div className="quote-line-row__total">
        <span>Total</span>
        <strong>{formatMoney(previewLineTotal(item, services, products), 'CLP')}</strong>
      </div>

      {item.itemType === 'PRODUCT' ? (
        <div className="quote-line-row__info">
          <span>{selectedProduct ? productUnitLabels[selectedProduct.unitOfMeasure] : 'Unidad no seleccionada'}</span>
          <span>Stock: {selectedProduct ? formatQuantity(selectedProduct.currentStock) : '0'}</span>
          <span>{selectedProduct?.controlsStock ? 'Controla stock' : 'Sin control de stock'}</span>
        </div>
      ) : null}

      <button
        className="icon-button icon-button--danger"
        type="button"
        title="Quitar item"
        aria-label={`Quitar item ${index + 1}`}
        onClick={onRemove}
      >
        <Ban size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

function TextInput({
  id,
  label,
  name,
  setState,
  state,
}: {
  id: string;
  label: string;
  name: keyof QuoteFormState;
  setState: React.Dispatch<React.SetStateAction<QuoteFormState>>;
  state: QuoteFormState;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={state[name]}
        onChange={(event) =>
          setState((current) => ({ ...current, [name]: event.target.value }))
        }
      />
    </div>
  );
}

function TextareaInput(props: Parameters<typeof TextInput>[0]) {
  const { id, label, name, setState, state } = props;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={4}
        value={state[name]}
        onChange={(event) =>
          setState((current) => ({ ...current, [name]: event.target.value }))
        }
      />
    </div>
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

// Fixed discount typed in currency units; null when it is not a valid amount.
function parseDiscountCents(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return 0;
  }

  const amount = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  return Math.round(amount * 100);
}

function getQuoteFormDefaults(quote?: QuoteDetail): QuoteFormState {
  return {
    customerEmail: quote?.customerEmailSnapshot ?? '',
    customerName: quote?.customerNameSnapshot ?? '',
    customerPhone: quote?.customerPhoneSnapshot ?? '',
    discount: quote?.discountCents ? String(quote.discountCents / 100) : '0',
    notes: quote?.notes ?? '',
    petId: quote?.petId ?? '',
    subjectName: quote?.subjectNameSnapshot ?? '',
    terms: quote?.terms ?? '',
    tutorId: quote?.tutorId ?? '',
    validUntil: quote?.validUntil ? quote.validUntil.slice(0, 10) : '',
    workSessionId: quote?.workSessionId ?? '',
  };
}

function getQuoteItemDefaults(quote?: QuoteDetail): QuoteLineDraft[] {
  if (!quote) {
    return [newManualLine()];
  }

  return quote.items.map((item) => ({
    description: item.itemType === 'MANUAL' ? item.description : '',
    id: item.id,
    itemType:
      item.itemType === 'SERVICE'
        ? 'SERVICE'
        : item.itemType === 'PRODUCT'
          ? 'PRODUCT'
          : 'MANUAL',
    productId: item.productId ?? '',
    productSearch:
      item.itemType === 'PRODUCT'
        ? [
            item.productNameSnapshot ?? item.description,
            item.productInternalCodeSnapshot,
            item.productBarcodeSnapshot,
          ]
            .filter(Boolean)
            .join(' - ')
        : '',
    quantity: formatQuantity(item.quantity),
    serviceId: item.serviceId ?? '',
    unitPrice: String(item.unitPriceCents / 100),
  }));
}

function newServiceLine(
  services: Service[],
  id: string = crypto.randomUUID(),
): QuoteLineDraft {
  return {
    description: '',
    id,
    itemType: 'SERVICE',
    productId: '',
    productSearch: '',
    quantity: '1',
    serviceId: services[0]?.id ?? '',
    unitPrice: '',
  };
}

function newProductLine(
  products: Product[],
  id: string = crypto.randomUUID(),
): QuoteLineDraft {
  const product = products[0];

  return {
    description: '',
    id,
    itemType: 'PRODUCT',
    productId: product?.id ?? '',
    productSearch: product ? getProductSearchLabel(product) : '',
    quantity: '1',
    serviceId: '',
    unitPrice: '',
  };
}

function newManualLine(id: string = crypto.randomUUID()): QuoteLineDraft {
  return {
    description: '',
    id,
    itemType: 'MANUAL',
    productId: '',
    productSearch: '',
    quantity: '1',
    serviceId: '',
    unitPrice: '',
  };
}

function toQuoteItemInputs(
  items: QuoteLineDraft[],
  services: Service[],
  products: Product[],
): QuoteItemInput[] | null {
  const parsedItems: QuoteItemInput[] = [];

  for (const [index, item] of items.entries()) {
    const quantity = Number(item.quantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return null;
    }

    if (item.itemType === 'SERVICE') {
      const service = services.find((candidate) => candidate.id === item.serviceId);
      if (!service?.active) {
        return null;
      }

      parsedItems.push({
        itemType: 'SERVICE',
        quantity,
        serviceId: service.id,
        sortOrder: index,
      });
    } else if (item.itemType === 'PRODUCT') {
      const product = products.find((candidate) => candidate.id === item.productId);
      if (!product?.active) {
        return null;
      }

      parsedItems.push({
        itemType: 'PRODUCT',
        productId: product.id,
        quantity,
        sortOrder: index,
      });
    } else {
      const unitPrice = Number(item.unitPrice);
      if (
        !item.description.trim() ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        return null;
      }

      parsedItems.push({
        description: item.description.trim(),
        itemType: 'MANUAL',
        quantity,
        sortOrder: index,
        unitPriceCents: Math.round(unitPrice * 100),
      });
    }
  }

  return parsedItems;
}

function previewLineTotal(
  item: QuoteLineDraft,
  services: Service[],
  products: Product[],
) {
  const quantity = Number(item.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }

  if (item.itemType === 'SERVICE') {
    const service = services.find((candidate) => candidate.id === item.serviceId);
    return Math.round(quantity * (service?.priceCents ?? 0));
  }

  if (item.itemType === 'PRODUCT') {
    const product = products.find((candidate) => candidate.id === item.productId);
    return Math.round(quantity * (product?.salePriceCents ?? 0));
  }

  const unitPrice = Number(item.unitPrice);
  return Number.isFinite(unitPrice) && unitPrice >= 0
    ? Math.round(quantity * unitPrice * 100)
    : 0;
}

function getQuoteItemTypeLabel(item: { itemType: QuoteItemInput['itemType'] }) {
  if (item.itemType === 'SERVICE') {
    return 'Servicio';
  }
  if (item.itemType === 'PRODUCT') {
    return 'Producto';
  }
  return 'Manual';
}

function filterProducts(products: Product[], search: string) {
  const normalizedSearch = search.trim().toLowerCase();
  if (!normalizedSearch) {
    return products.slice(0, 40);
  }

  return products
    .filter((product) =>
      [product.name, product.internalCode, product.barcode, product.brand]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalizedSearch)),
    )
    .slice(0, 40);
}

function getProductSearchLabel(product: Product) {
  return [
    product.name,
    product.internalCode ? `Cod. ${product.internalCode}` : null,
    product.barcode ? `Barcode ${product.barcode}` : null,
  ]
    .filter(Boolean)
    .join(' - ');
}

function getTutorName(tutor: Tutor) {
  return `${tutor.firstName} ${tutor.lastName}`.trim();
}

function formatQuantity(value: string) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? String(numberValue) : value;
}

function formatMoney(cents: number, currencyCode: string) {
  try {
    return new Intl.NumberFormat('es-CL', {
      currency: currencyCode,
      style: 'currency',
    }).format(cents / 100);
  } catch {
    return `${currencyCode} ${cents / 100}`;
  }
}

function formatBytes(sizeBytes: number) {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  return `${(sizeBytes / 1024).toFixed(1)} KB`;
}

async function invalidateQuotes(
  queryClient: ReturnType<typeof useQueryClient>,
  quoteId: string | null,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['quotes'] }),
    quoteId
      ? queryClient.invalidateQueries({ queryKey: ['quote', quoteId] })
      : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['activity', 'QUOTE'] }),
    queryClient.invalidateQueries({ queryKey: ['activity', 'CUSTOMER'] }),
    queryClient.invalidateQueries({ queryKey: ['activity', 'SUBJECT'] }),
    queryClient.invalidateQueries({ queryKey: ['activity', 'WORK_SESSION'] }),
  ]);
}
