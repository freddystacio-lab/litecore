import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Barcode,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Tag,
  XCircle,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react';
import {
  cancelSale,
  confirmSale,
  createSale,
  createSalePayment,
  getSale,
  listSalePayments,
  listPets,
  listProducts,
  listSales,
  listServices,
  listTutors,
  voidPayment,
  updateSaleDiscount,
  voidSale,
  type Payment,
  type PaymentInput,
  type PaymentMethod,
  type Pet,
  type Product,
  type ProductUnitOfMeasure,
  type SaleDetail,
  type SaleInput,
  type SaleItemInput,
  type SaleItemStockHandling,
  type SaleSourceType,
  type SaleStatus,
  type SaleSummary,
  type Service,
  type Tutor,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { ActivityTimeline } from '../components/ActivityTimeline';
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
  dateTimeInputToIso,
  formatDateTime,
  optionalText,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const saleStatusLabels: Record<SaleStatus, string> = {
  CANCELLED: 'Cancelada',
  CONFIRMED: 'Confirmada',
  DRAFT: 'Borrador',
  PENDING: 'Pendiente',
  VOIDED: 'Anulada',
};

const saleSourceLabels: Record<SaleSourceType, string> = {
  DIRECT: 'Directa',
  QUOTE: 'Cotizacion',
  WORK_SESSION: 'Atencion',
};

const paymentMethodLabels: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  CASH: 'Efectivo',
  OTHER: 'Otro',
};

const stockHandlingLabels: Record<SaleItemStockHandling, string> = {
  ALREADY_MOVED: 'Stock ya movido por atencion',
  NOT_STOCK_ITEM: 'No mueve stock',
  NO_STOCK_CONTROL: 'Producto sin control de stock',
  SALE_MOVES_STOCK: 'Mueve stock al confirmar',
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

const saleStatuses = Object.keys(saleStatusLabels) as SaleStatus[];

type SaleLineDraft = {
  description: string;
  id: string;
  itemType: 'MANUAL' | 'PRODUCT' | 'SERVICE';
  productId: string;
  productSearch: string;
  quantity: string;
  serviceId: string;
  unitPrice: string;
};

type SaleFormState = {
  customerName: string;
  customerPhone: string;
  discount: string;
  notes: string;
  petId: string;
  status: Extract<SaleStatus, 'DRAFT' | 'PENDING'>;
  subjectName: string;
  tutorId: string;
};

type ReasonDialogState = {
  mode: 'cancel' | 'void';
  sale: SaleDetail;
};

type PaymentDialogState = {
  sale: SaleDetail;
};

type VoidPaymentDialogState = {
  payment: Payment;
  sale: SaleDetail;
};

export function SalesPage() {
  const auth = useAuth();
  const { labels, settingsQuery } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const isAdmin = auth.session?.user.role === 'ADMIN';
  const [statusFilter, setStatusFilter] = useState<SaleStatus | 'ALL'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<SaleSourceType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const createDialog = useDialogPresence<true>();
  const reasonDialog = useDialogPresence<ReasonDialogState>();
  const paymentDialog = useDialogPresence<PaymentDialogState>();
  const voidPaymentDialog = useDialogPresence<VoidPaymentDialogState>();
  const discountDialog = useDialogPresence<{ sale: SaleDetail }>();
  const confirmDialog = useDialogPresence<{ sale: SaleDetail }>();

  const salesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => {
      const currentToken = auth.session?.accessToken;
      if (!currentToken) {
        throw new Error('Missing authenticated session.');
      }

      return listSales(currentToken, {
        search,
        sourceType: sourceFilter === 'ALL' ? undefined : sourceFilter,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
    },
    queryKey: ['sales', token, statusFilter, sourceFilter, search],
  });

  const selectedSaleQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => {
      const currentToken = auth.session?.accessToken;
      if (!currentToken) {
        throw new Error('Missing authenticated session.');
      }

      return getSale(currentToken, selectedId!);
    },
    queryKey: ['sale', token, selectedId],
  });

  const paymentsQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => {
      const currentToken = auth.session?.accessToken;
      if (!currentToken) {
        throw new Error('Missing authenticated session.');
      }

      return listSalePayments(currentToken, selectedId!);
    },
    queryKey: ['sale-payments', token, selectedId],
  });

  const tutorsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listTutors(token!),
    queryKey: ['tutors', 'sale-lookup'],
  });

  const petsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listPets(token!),
    queryKey: ['pets', 'sale-lookup'],
  });

  const servicesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listServices(token!),
    queryKey: ['services', 'sale-lookup'],
  });

  const productsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProducts(token!, { active: true }),
    queryKey: ['products', 'sale-lookup', 'active'],
  });

  const createMutation = useMutation({
    mutationFn: (input: SaleInput) => createSale(token!, input),
    onSuccess: async (sale) => {
      createDialog.close();
      setSelectedId(sale.id);
      await invalidateSales(queryClient, sale.id);
    },
  });

  const discountMutation = useMutation({
    mutationFn: (input: { discountCents: number; sale: SaleDetail }) =>
      updateSaleDiscount(token!, input.sale.id, input.discountCents),
    onSuccess: async (sale) => {
      discountDialog.close();
      setSelectedId(sale.id);
      await invalidateSales(queryClient, sale.id);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (sale: SaleDetail) => confirmSale(token!, sale.id),
    onSuccess: async (sale) => {
      confirmDialog.close();
      setSelectedId(sale.id);
      await invalidateSales(queryClient, sale.id);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (input: { reason: string; sale: SaleDetail }) =>
      cancelSale(token!, input.sale.id, input.reason),
    onSuccess: async (sale) => {
      reasonDialog.close();
      setSelectedId(sale.id);
      await invalidateSales(queryClient, sale.id);
    },
  });

  const voidMutation = useMutation({
    mutationFn: (input: { reason: string; sale: SaleDetail }) =>
      voidSale(token!, input.sale.id, input.reason),
    onSuccess: async (sale) => {
      reasonDialog.close();
      setSelectedId(sale.id);
      await invalidateSales(queryClient, sale.id);
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: (input: { payment: PaymentInput; sale: SaleDetail }) =>
      createSalePayment(token!, input.sale.id, input.payment),
    onSuccess: async (payment) => {
      paymentDialog.close();
      setSelectedId(payment.saleId);
      await invalidateSales(queryClient, payment.saleId);
    },
  });

  const voidPaymentMutation = useMutation({
    mutationFn: (input: { payment: Payment; reason: string }) =>
      voidPayment(token!, input.payment.id, input.reason),
    onSuccess: async (payment) => {
      voidPaymentDialog.close();
      setSelectedId(payment.saleId);
      await invalidateSales(queryClient, payment.saleId);
    },
  });

  useRedirectOnUnauthorized(salesQuery.error);
  useRedirectOnUnauthorized(selectedSaleQuery.error);
  useRedirectOnUnauthorized(tutorsQuery.error);
  useRedirectOnUnauthorized(petsQuery.error);
  useRedirectOnUnauthorized(servicesQuery.error);
  useRedirectOnUnauthorized(productsQuery.error);
  useRedirectOnUnauthorized(createMutation.error);
  useRedirectOnUnauthorized(confirmMutation.error);
  useRedirectOnUnauthorized(cancelMutation.error);
  useRedirectOnUnauthorized(voidMutation.error);
  useRedirectOnUnauthorized(paymentsQuery.error);
  useRedirectOnUnauthorized(createPaymentMutation.error);
  useRedirectOnUnauthorized(voidPaymentMutation.error);

  const sales = salesQuery.data ?? [];
  const selectedSale = selectedSaleQuery.data;
  const tutors = tutorsQuery.data ?? [];
  const pets = petsQuery.data ?? [];
  const services = servicesQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const currencyCode =
    selectedSale?.currencyCode ??
    settingsQuery.data?.localization.currencyCode ??
    'CLP';
  const summary = useMemo(() => summarizeSales(sales), [sales]);
  const isRefreshing =
    salesQuery.isFetching ||
    selectedSaleQuery.isFetching ||
    paymentsQuery.isFetching ||
    tutorsQuery.isFetching ||
    petsQuery.isFetching ||
    servicesQuery.isFetching ||
    productsQuery.isFetching;

  useEffect(() => {
    if (!selectedId && sales.length > 0) {
      setSelectedId(sales[0].id);
    }
  }, [sales, selectedId]);

  useEffect(() => {
    if (
      selectedId &&
      !salesQuery.isFetching &&
      sales.length > 0 &&
      !sales.some((sale) => sale.id === selectedId)
    ) {
      setSelectedId(sales[0].id);
    }
  }, [sales, salesQuery.isFetching, selectedId]);

  return (
    <div className="resource-page sales-page">
      <section className="page-heading">
        <div>
          <p>Gestion comercial</p>
          <h1>Ventas</h1>
        </div>
        <div className="page-heading__actions">
          <button
            className="button button--primary"
            type="button"
            onClick={() => {
              createMutation.reset();
              createDialog.open(true);
            }}
          >
            <Plus size={17} aria-hidden="true" />
            Nueva venta
          </button>
        </div>
      </section>

      <div className="permission-note" role="status">
        <ShoppingCart size={17} aria-hidden="true" />
        <span>
          Venta interna MVP. Pagos, caja y comprobantes tributarios vienen en
          hitos posteriores; el stock solo cambia al confirmar o anular en el
          backend.
        </span>
      </div>

      <SalesSummary summary={summary} />

      <section className="resource-panel">
        <div className="resource-toolbar sales-toolbar">
          <div className="toolbar-summary">
            <strong>{sales.length}</strong>
            <span>ventas visibles</span>
          </div>

          <label className="toolbar-select">
            Estado
            <select
              value={statusFilter}
              onChange={(event) => {
                setSelectedId(null);
                setStatusFilter(event.target.value as SaleStatus | 'ALL');
              }}
            >
              <option value="ALL">Todos</option>
              {saleStatuses.map((status) => (
                <option key={status} value={status}>
                  {saleStatusLabels[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="toolbar-select">
            Origen
            <select
              value={sourceFilter}
              onChange={(event) => {
                setSelectedId(null);
                setSourceFilter(event.target.value as SaleSourceType | 'ALL');
              }}
            >
              <option value="ALL">Todos</option>
              {Object.entries(saleSourceLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="search-field">
            <span className="sr-only">Buscar venta</span>
            <Search size={17} aria-hidden="true" />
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
              void salesQuery.refetch();
              if (selectedId) {
                void selectedSaleQuery.refetch();
                void paymentsQuery.refetch();
              }
              void tutorsQuery.refetch();
              void petsQuery.refetch();
              void servicesQuery.refetch();
              void productsQuery.refetch();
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

        {salesQuery.isLoading ? (
          <LoadingState label="Cargando ventas" />
        ) : salesQuery.isError ? (
          <ErrorState
            error={salesQuery.error}
            fallback="No se pudieron cargar las ventas."
          />
        ) : sales.length === 0 ? (
          <EmptyState
            title="Todavia no hay ventas"
            action={
              <button
                className="button button--primary"
                type="button"
                onClick={() => createDialog.open(true)}
              >
                <Plus size={17} aria-hidden="true" />
                Crear venta directa
              </button>
            }
          >
            Crea una venta interna directa con servicios, productos o items
            manuales.
          </EmptyState>
        ) : (
          <div className="sales-workspace">
            <SaleList
              sales={sales}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <div className="sale-detail-panel">
              {selectedSaleQuery.isLoading ? (
                <LoadingState label="Cargando detalle" />
              ) : selectedSaleQuery.isError ? (
                <ErrorState
                  error={selectedSaleQuery.error}
                  fallback="No se pudo cargar el detalle de la venta."
                  onRetry={() => void selectedSaleQuery.refetch()}
                />
              ) : selectedSale ? (
                <SaleDetailView
                  currencyCode={currencyCode}
                  isAdmin={isAdmin}
                  isMutating={
                    confirmMutation.isPending ||
                    cancelMutation.isPending ||
                    voidMutation.isPending
                  }
                  sale={selectedSale}
                  actionError={cancelMutation.error || voidMutation.error}
                  payments={paymentsQuery.data ?? []}
                  paymentsError={paymentsQuery.error}
                  paymentsLoading={paymentsQuery.isLoading}
                  onCancel={() => {
                    cancelMutation.reset();
                    reasonDialog.open({ mode: 'cancel', sale: selectedSale });
                  }}
                  onChangeDiscount={() => {
                    discountMutation.reset();
                    discountDialog.open({ sale: selectedSale });
                  }}
                  onConfirm={() => {
                    confirmMutation.reset();
                    confirmDialog.open({ sale: selectedSale });
                  }}
                  onRegisterPayment={() => {
                    createPaymentMutation.reset();
                    paymentDialog.open({ sale: selectedSale });
                  }}
                  onRetryPayments={() => void paymentsQuery.refetch()}
                  onVoid={() => {
                    voidMutation.reset();
                    reasonDialog.open({ mode: 'void', sale: selectedSale });
                  }}
                  onVoidPayment={(payment) => {
                    voidPaymentMutation.reset();
                    voidPaymentDialog.open({ payment, sale: selectedSale });
                  }}
                />
              ) : (
                <EmptyState title="Selecciona una venta">
                  El detalle comercial aparecera aqui.
                </EmptyState>
              )}
            </div>
          </div>
        )}
      </section>

      {createDialog.value ? (
        <ResourceDialog
          title="Nueva venta directa"
          subtitle="Crea una venta interna; confirmar es una accion separada."
          isClosing={createDialog.isClosing}
          onClose={createDialog.close}
        >
          <SaleForm
            canEditDiscount={isAdmin}
            currencyCode={currencyCode}
            error={createMutation.error}
            isSaving={createMutation.isPending}
            labels={labels}
            pets={pets}
            products={products}
            services={services}
            tutors={tutors}
            onCancel={createDialog.close}
            onSubmit={(input) => createMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {reasonDialog.value ? (
        <ResourceDialog
          title={
            reasonDialog.value.mode === 'void'
              ? `Anular ${reasonDialog.value.sale.number}`
              : `Cancelar ${reasonDialog.value.sale.number}`
          }
          subtitle={
            reasonDialog.value.mode === 'void'
              ? 'Solo ADMIN puede anular una venta confirmada.'
              : 'Cancelar aplica solo a borradores o pendientes.'
          }
          isClosing={reasonDialog.isClosing}
          onClose={reasonDialog.close}
        >
          <ReasonForm
            error={
              reasonDialog.value.mode === 'void'
                ? voidMutation.error
                : cancelMutation.error
            }
            isSaving={
              reasonDialog.value.mode === 'void'
                ? voidMutation.isPending
                : cancelMutation.isPending
            }
            mode={reasonDialog.value.mode}
            onCancel={reasonDialog.close}
            onSubmit={(reason) => {
              if (reasonDialog.value?.mode === 'void') {
                voidMutation.mutate({ reason, sale: reasonDialog.value.sale });
              } else if (reasonDialog.value) {
                cancelMutation.mutate({ reason, sale: reasonDialog.value.sale });
              }
            }}
          />
        </ResourceDialog>
      ) : null}

      {paymentDialog.value ? (
        <ResourceDialog
          title={
            paymentDialog.value.sale.balanceCents ===
            paymentDialog.value.sale.totalCents
              ? `Registrar pago ${paymentDialog.value.sale.number}`
              : `Registrar abono ${paymentDialog.value.sale.number}`
          }
          subtitle="Registro interno. No procesa tarjetas ni emite documento tributario."
          isClosing={paymentDialog.isClosing}
          onClose={paymentDialog.close}
        >
          <PaymentForm
            currencyCode={currencyCode}
            error={createPaymentMutation.error}
            isSaving={createPaymentMutation.isPending}
            sale={paymentDialog.value.sale}
            onCancel={paymentDialog.close}
            onSubmit={(payment) =>
              createPaymentMutation.mutate({
                payment,
                sale: paymentDialog.value!.sale,
              })
            }
          />
        </ResourceDialog>
      ) : null}

      {confirmDialog.value ? (
        <ResourceDialog
          title={`Confirmar ${confirmDialog.value.sale.number}`}
          subtitle="Confirmar una venta no se puede deshacer; solo un ADMIN puede anularla."
          isClosing={confirmDialog.isClosing}
          onClose={confirmDialog.close}
        >
          <ConfirmSaleSummary
            currencyCode={currencyCode}
            error={confirmMutation.error}
            isSaving={confirmMutation.isPending}
            sale={confirmDialog.value.sale}
            onCancel={confirmDialog.close}
            onConfirm={() => confirmMutation.mutate(confirmDialog.value!.sale)}
          />
        </ResourceDialog>
      ) : null}

      {discountDialog.value ? (
        <ResourceDialog
          title={`Descuento ${discountDialog.value.sale.number}`}
          subtitle="Monto fijo. Solo ADMIN, en ventas en borrador o pendientes."
          isClosing={discountDialog.isClosing}
          onClose={discountDialog.close}
        >
          <SaleDiscountForm
            currencyCode={currencyCode}
            error={discountMutation.error}
            isSaving={discountMutation.isPending}
            sale={discountDialog.value.sale}
            onCancel={discountDialog.close}
            onSubmit={(discountCents) =>
              discountMutation.mutate({
                discountCents,
                sale: discountDialog.value!.sale,
              })
            }
          />
        </ResourceDialog>
      ) : null}

      {voidPaymentDialog.value ? (
        <ResourceDialog
          title={`Anular pago ${formatMoney(
            voidPaymentDialog.value.payment.amountCents,
            currencyCode,
          )}`}
          subtitle="Solo ADMIN puede anular pagos activos; el saldo se recalcula desde el backend."
          isClosing={voidPaymentDialog.isClosing}
          onClose={voidPaymentDialog.close}
        >
          <VoidPaymentForm
            error={voidPaymentMutation.error}
            isSaving={voidPaymentMutation.isPending}
            payment={voidPaymentDialog.value.payment}
            onCancel={voidPaymentDialog.close}
            onSubmit={(reason) =>
              voidPaymentMutation.mutate({
                payment: voidPaymentDialog.value!.payment,
                reason,
              })
            }
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function SalesSummary({
  summary,
}: {
  summary: Record<SaleStatus, { count: number; totalCents: number }>;
}) {
  return (
    <section className="sales-summary" aria-label="Resumen de ventas">
      {saleStatuses.map((status) => (
        <div key={status} className="work-session-info-tile">
          <span>{saleStatusLabels[status]}</span>
          <strong>{summary[status].count}</strong>
          <small>{formatMoney(summary[status].totalCents, 'CLP')}</small>
        </div>
      ))}
    </section>
  );
}

function SaleList({
  onSelect,
  sales,
  selectedId,
}: {
  onSelect: (id: string) => void;
  sales: SaleSummary[];
  selectedId: string | null;
}) {
  return (
    <div className="table-wrap sales-list">
      <table className="data-table">
        <thead>
          <tr>
            <th>Numero</th>
            <th>Estado</th>
            <th>Fecha</th>
            <th>Cliente/sujeto</th>
            <th>Origen</th>
            <th>Items</th>
            <th>Total</th>
            <th>Saldo</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            <tr
              key={sale.id}
              className={selectedId === sale.id ? 'data-table__row--active' : ''}
            >
              <td>
                <strong>{sale.number}</strong>
              </td>
              <td>
                <span className={`status-chip status-chip--${sale.status.toLowerCase()}`}>
                  {saleStatusLabels[sale.status]}
                </span>
              </td>
              <td>{formatDateTime(sale.issuedAt)}</td>
              <td>
                <span>{sale.customerNameSnapshot ?? 'Cliente no informado'}</span>
                <small>{sale.subjectNameSnapshot ?? 'Sin mascota/sujeto'}</small>
              </td>
              <td>{saleSourceLabels[sale.sourceType]}</td>
              <td>{sale.itemCount}</td>
              <td>{formatMoney(sale.totalCents, sale.currencyCode)}</td>
              <td>
                <span>{formatMoney(sale.balanceCents, sale.currencyCode)}</span>
                <small>{getSalePaymentState(sale).label}</small>
              </td>
              <td>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => onSelect(sale.id)}
                >
                  <Eye size={17} aria-hidden="true" />
                  Ver detalle
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SaleDetailView({
  actionError,
  currencyCode,
  isAdmin,
  isMutating,
  onCancel,
  onChangeDiscount,
  onConfirm,
  onRegisterPayment,
  onRetryPayments,
  onVoid,
  onVoidPayment,
  payments,
  paymentsError,
  paymentsLoading,
  sale,
}: {
  actionError: unknown;
  currencyCode: string;
  isAdmin: boolean;
  isMutating: boolean;
  onCancel: () => void;
  onChangeDiscount: () => void;
  onConfirm: () => void;
  onRegisterPayment: () => void;
  onRetryPayments: () => void;
  onVoid: () => void;
  onVoidPayment: (payment: Payment) => void;
  payments: Payment[];
  paymentsError: unknown;
  paymentsLoading: boolean;
  sale: SaleDetail;
}) {
  const canConfirm = sale.status === 'DRAFT' || sale.status === 'PENDING';
  const canCancel = canConfirm;
  const canChangeDiscount = canConfirm && isAdmin;
  const canVoid = sale.status === 'CONFIRMED' && isAdmin;
  const canReceivePayment =
    (sale.status === 'PENDING' || sale.status === 'CONFIRMED') &&
    sale.balanceCents > 0;
  const isTerminal = sale.status === 'CANCELLED' || sale.status === 'VOIDED';
  const paymentState = getSalePaymentState(sale);

  return (
    <article className="sale-detail">
      <header className="quote-detail__header">
        <div>
          <span className={`status-chip status-chip--${sale.status.toLowerCase()}`}>
            {saleStatusLabels[sale.status]}
          </span>
          <h2>{sale.number}</h2>
          <p>
            {saleSourceLabels[sale.sourceType]} - Emitida{' '}
            {formatDateTime(sale.issuedAt)}
          </p>
        </div>
        <div className="quote-detail__actions">
          <ActivityTimeline
            entityId={sale.id}
            entityLabel="Venta"
            entityType="SALE"
            labels={{
              appointment: 'Cita',
              clinicalRecord: 'Ficha clinica',
              pet: 'Mascota',
              reminder: 'Recordatorio',
              service: 'Servicio',
              tutor: 'Tutor',
            }}
            subject={sale.number}
          />
        </div>
      </header>

      <div className="quote-meta-grid">
        <InfoTile label="Cliente" value={optionalText(sale.customerNameSnapshot)} />
        <InfoTile label="Mascota/sujeto" value={optionalText(sale.subjectNameSnapshot)} />
        <InfoTile label="Origen" value={saleSourceLabels[sale.sourceType]} />
        <InfoTile label="Responsable" value={optionalText(sale.professionalNameSnapshot)} />
      </div>

      <section className="quote-section sale-payment-section">
        <div className="quote-section__heading">
          <div>
            <span
              className={`status-chip status-chip--${paymentState.tone}`}
            >
              {paymentState.label}
            </span>
            <h3>Pagos y saldo</h3>
            <p>No procesa tarjetas ni emite documento tributario.</p>
          </div>
          {canReceivePayment ? (
            <button
              className="button button--primary"
              type="button"
              onClick={onRegisterPayment}
            >
              <DollarSign size={17} aria-hidden="true" />
              {sale.paidCents > 0 ? 'Registrar abono' : 'Registrar pago'}
            </button>
          ) : null}
        </div>

        <div className="quote-meta-grid">
          <InfoTile label="Total venta" value={formatMoney(sale.totalCents, currencyCode)} />
          <InfoTile label="Pagado" value={formatMoney(sale.paidCents, currencyCode)} />
          <InfoTile label="Saldo pendiente" value={formatMoney(sale.balanceCents, currencyCode)} />
          <InfoTile label="Pagos registrados" value={String(sale.paymentCount)} />
        </div>

        {sale.hasVoidedPayments ? (
          <div className="permission-note">
            <RotateCcw size={17} aria-hidden="true" />
            <span>Con pagos anulados. El saldo visible ya excluye pagos anulados.</span>
          </div>
        ) : null}

        {paymentsLoading ? (
          <LoadingState label="Cargando pagos" />
        ) : paymentsError ? (
          <ErrorState
            error={paymentsError}
            fallback="No se pudieron cargar los pagos de la venta."
            onRetry={onRetryPayments}
          />
        ) : (
          <PaymentList
            currencyCode={currencyCode}
            isAdmin={isAdmin}
            payments={payments}
            onVoidPayment={onVoidPayment}
          />
        )}

        {!canReceivePayment && sale.balanceCents > 0 ? (
          <div className="permission-note">
            <Ban size={17} aria-hidden="true" />
            <span>
              Esta venta no permite registrar pagos en su estado actual.
            </span>
          </div>
        ) : null}
      </section>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Items de venta</h3>
            <p>Snapshots historicos; no se recalculan desde catalogo.</p>
          </div>
          <strong>{formatMoney(sale.totalCents, currencyCode)}</strong>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Descripcion</th>
                <th>Cantidad</th>
                <th>Precio</th>
                <th>Total</th>
                <th>Stock</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item) => (
                <tr key={item.id}>
                  <td>{getItemTypeLabel(item.itemType)}</td>
                  <td>
                    <strong>{item.description}</strong>
                    <small>
                      {[item.productInternalCodeSnapshot, item.productBarcodeSnapshot]
                        .filter(Boolean)
                        .join(' - ') || 'Sin codigo historico'}
                    </small>
                  </td>
                  <td>
                    {formatQuantity(item.quantity)}{' '}
                    {item.productUnitOfMeasureSnapshot
                      ? productUnitLabels[item.productUnitOfMeasureSnapshot]
                      : ''}
                  </td>
                  <td>{formatMoney(item.unitPriceCents, currencyCode)}</td>
                  <td>{formatMoney(item.lineTotalCents, currencyCode)}</td>
                  <td>
                    <span>{stockHandlingLabels[item.stockHandling]}</span>
                    <small>
                      {item.inventoryMovementId
                        ? 'Movimiento registrado'
                        : 'Sin movimiento asociado aun'}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="quote-section">
        <div className="quote-meta-grid">
          <InfoTile label="Subtotal" value={formatMoney(sale.subtotalCents, currencyCode)} />
          <InfoTile label="Descuento" value={formatMoney(-sale.discountCents, currencyCode)} />
          <InfoTile label="Confirmada" value={sale.confirmedAt ? formatDateTime(sale.confirmedAt) : 'No'} />
          <InfoTile
            label={sale.status === 'VOIDED' ? 'Anulada' : 'Cancelada'}
            value={
              sale.voidedAt
                ? formatDateTime(sale.voidedAt)
                : sale.cancelledAt
                  ? formatDateTime(sale.cancelledAt)
                  : 'No'
            }
          />
        </div>
        {canChangeDiscount ? (
          <div className="form-actions">
            <button
              className="button button--secondary"
              type="button"
              disabled={isMutating}
              onClick={onChangeDiscount}
            >
              <Tag size={17} aria-hidden="true" />
              Cambiar descuento
            </button>
          </div>
        ) : null}
        {sale.notes ? (
          <p className="sale-detail__note">Nota interna registrada.</p>
        ) : null}
        {sale.cancellationReason || sale.voidReason ? (
          <p className="sale-detail__note">
            Motivo: {sale.cancellationReason ?? sale.voidReason}
          </p>
        ) : null}
      </section>

      <div className="sensitive-note">
        <Barcode size={18} aria-hidden="true" />
        <span>
          DRAFT y PENDING no mueven stock. CONFIRMED crea SALE_OUT cuando
          corresponde; VOIDED revierte con SALE_VOID solo si la venta habia
          movido stock.
        </span>
      </div>

      {actionError ? (
        <FormAlert error={actionError} fallback="No se pudo ejecutar la accion." />
      ) : null}

      <div className="quote-transition-actions sale-actions">
        {canConfirm ? (
          <button
            className="button button--primary"
            type="button"
            disabled={isMutating}
            onClick={onConfirm}
          >
            {isMutating ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} aria-hidden="true" />
            )}
            Confirmar
          </button>
        ) : null}
        {canCancel ? (
          <button
            className="button button--secondary"
            type="button"
            disabled={isMutating}
            onClick={onCancel}
          >
            <XCircle size={17} aria-hidden="true" />
            Cancelar
          </button>
        ) : null}
        {sale.status === 'CONFIRMED' ? (
          <button
            className="button button--danger"
            type="button"
            disabled={isMutating || !canVoid}
            onClick={onVoid}
          >
            <RotateCcw size={17} aria-hidden="true" />
            Anular
          </button>
        ) : null}
      </div>

      {!canVoid && sale.status === 'CONFIRMED' && !isAdmin ? (
        <div className="permission-note">
          <Ban size={17} aria-hidden="true" />
          <span>La anulacion de una venta confirmada esta reservada para ADMIN.</span>
        </div>
      ) : null}

      {isTerminal ? (
        <div className="permission-note">
          <Ban size={17} aria-hidden="true" />
          <span>Esta venta esta cerrada y no permite nuevas acciones.</span>
        </div>
      ) : null}
    </article>
  );
}

function PaymentList({
  currencyCode,
  isAdmin,
  onVoidPayment,
  payments,
}: {
  currencyCode: string;
  isAdmin: boolean;
  onVoidPayment: (payment: Payment) => void;
  payments: Payment[];
}) {
  if (payments.length === 0) {
    return (
      <EmptyState title="Sin pagos registrados">
        Registra un pago total o abono cuando la venta este pendiente o
        confirmada.
      </EmptyState>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table payment-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Metodo</th>
            <th>Monto</th>
            <th>Referencia</th>
            <th>Estado</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td>{formatDateTime(payment.receivedAt)}</td>
              <td>{paymentMethodLabels[payment.method]}</td>
              <td>{formatMoney(payment.amountCents, currencyCode)}</td>
              <td>
                <span>{summarizeReference(payment.reference)}</span>
                {payment.notes ? <small>Nota interna registrada</small> : null}
              </td>
              <td>
                <span
                  className={`status-chip status-chip--${
                    payment.isVoided ? 'voided' : 'active'
                  }`}
                >
                  {payment.isVoided ? 'Anulado' : 'Activo'}
                </span>
                {payment.voidedAt ? <small>{formatDateTime(payment.voidedAt)}</small> : null}
              </td>
              <td>
                {!payment.isVoided && isAdmin ? (
                  <button
                    className="button button--secondary"
                    type="button"
                    onClick={() => onVoidPayment(payment)}
                  >
                    <RotateCcw size={17} aria-hidden="true" />
                    Anular
                  </button>
                ) : !payment.isVoided ? (
                  <span className="field-hint">Solo ADMIN</span>
                ) : (
                  <span className="field-hint">Sin accion</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaymentForm({
  currencyCode,
  error,
  isSaving,
  onCancel,
  onSubmit,
  sale,
}: {
  currencyCode: string;
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: PaymentInput) => void;
  sale: SaleDetail;
}) {
  const [amount, setAmount] = useState(String(sale.balanceCents / 100));
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [receivedAt, setReceivedAt] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(
    amount.trim() !== String(sale.balanceCents / 100) ||
      method !== 'CASH' ||
      receivedAt.trim().length > 0 ||
      reference.trim().length > 0 ||
      notes.trim().length > 0,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const amountValue = Number(amount);
    const amountCents = Math.round(amountValue * 100);

    if (!Number.isFinite(amountValue) || amountCents <= 0) {
      setFormError('Ingresa un monto valido mayor a cero.');
      return;
    }

    if (amountCents > sale.balanceCents) {
      setFormError('El pago supera el saldo pendiente.');
      return;
    }

    if (
      method === 'CARD' &&
      containsLongCardLikeNumber(`${reference} ${notes}`)
    ) {
      setFormError('No ingreses numeros completos de tarjeta.');
      return;
    }

    onSubmit({
      amountCents,
      method,
      notes: toNullableString(notes),
      receivedAt: receivedAt ? dateTimeInputToIso(receivedAt) : undefined,
      reference: toNullableString(reference),
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="sensitive-note">
        <CreditCard size={18} aria-hidden="true" />
        <span>
          Registro interno. No ingreses numeros completos de tarjeta.
        </span>
      </div>

      <div className="quote-meta-grid">
        <InfoTile label="Saldo pendiente" value={formatMoney(sale.balanceCents, currencyCode)} />
        <InfoTile label="Pagado" value={formatMoney(sale.paidCents, currencyCode)} />
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="payment-amount">Monto</label>
          <input
            id="payment-amount"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="payment-method">Metodo</label>
          <select
            id="payment-method"
            value={method}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
          >
            {Object.entries(paymentMethodLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="payment-received-at">Fecha opcional</label>
          <input
            id="payment-received-at"
            type="datetime-local"
            value={receivedAt}
            onChange={(event) => setReceivedAt(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="payment-reference">Referencia opcional</label>
          <input
            id="payment-reference"
            maxLength={120}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="payment-notes">Notas opcionales</label>
        <textarea
          id="payment-notes"
          maxLength={500}
          rows={4}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>

      <div className="quote-line-actions">
        <button
          className="button button--secondary"
          type="button"
          onClick={() => setAmount(String(sale.balanceCents / 100))}
        >
          <DollarSign size={17} aria-hidden="true" />
          Pagar saldo
        </button>
      </div>

      {method === 'CARD' ? (
        <p className="form-note">
          Registro interno. No ingreses numeros completos de tarjeta.
        </p>
      ) : null}

      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo registrar el pago." />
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
          Registrar pago
        </button>
      </div>
    </form>
  );
}

function VoidPaymentForm({
  error,
  isSaving,
  onCancel,
  onSubmit,
  payment,
}: {
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
  payment: Payment;
}) {
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(reason.trim().length > 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!reason.trim()) {
      setFormError('Ingresa el motivo obligatorio.');
      return;
    }
    onSubmit(reason.trim());
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="sensitive-note">
        <RotateCcw size={18} aria-hidden="true" />
        <span>
          El pago no se borra. Queda anulado y el saldo se recalcula sin este
          monto.
        </span>
      </div>
      <div className="field">
        <label htmlFor="payment-void-reason">Motivo obligatorio</label>
        <textarea
          id="payment-void-reason"
          rows={5}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {payment.reference ? (
        <p className="form-note">
          Referencia: {summarizeReference(payment.reference)}
        </p>
      ) : null}
      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo anular el pago." />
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
          ) : null}
          Anular pago
        </button>
      </div>
    </form>
  );
}

function SaleForm({
  canEditDiscount,
  currencyCode,
  error,
  isSaving,
  labels,
  onCancel,
  onSubmit,
  pets,
  products,
  services,
  tutors,
}: {
  canEditDiscount: boolean;
  currencyCode: string;
  error: unknown;
  isSaving: boolean;
  labels: { pet: string; tutor: string };
  onCancel: () => void;
  onSubmit: (input: SaleInput) => void;
  pets: Pet[];
  products: Product[];
  services: Service[];
  tutors: Tutor[];
}) {
  const [form, setForm] = useState<SaleFormState>({
    customerName: '',
    customerPhone: '',
    discount: '0',
    notes: '',
    petId: '',
    status: 'DRAFT',
    subjectName: '',
    tutorId: '',
  });
  const [items, setItems] = useState<SaleLineDraft[]>([newManualLine()]);
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(true);
  const activeServices = services.filter((service) => service.active);
  const activeProducts = products.filter((product) => product.active);
  const petsForTutor = form.tutorId
    ? pets.filter((pet) => pet.tutorId === form.tutorId)
    : pets;
  const totalPreview = items.reduce(
    (total, item) => total + previewLineTotal(item, activeServices, activeProducts),
    0,
  );
  const discountPreviewCents = canEditDiscount
    ? (parseDiscountCents(form.discount) ?? 0)
    : 0;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsedItems = toSaleItemInputs(items, activeServices, activeProducts);

    if (!parsedItems || parsedItems.length === 0) {
      setFormError('Agrega al menos un item valido a la venta.');
      return;
    }

    const discountCents = canEditDiscount ? parseDiscountCents(form.discount) : 0;
    if (discountCents === null) {
      setFormError('El descuento debe ser un monto igual o mayor que cero.');
      return;
    }

    if (discountCents > totalPreview) {
      setFormError('El descuento no puede superar el subtotal.');
      return;
    }

    onSubmit({
      customerName: toNullableString(form.customerName),
      customerPhone: toNullableString(form.customerPhone),
      discountCents: canEditDiscount ? discountCents : undefined,
      items: parsedItems,
      notes: toNullableString(form.notes),
      petId: form.petId || undefined,
      status: form.status,
      subjectName: toNullableString(form.subjectName),
      tutorId: form.tutorId || undefined,
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="sensitive-note">
        <ShoppingCart size={18} aria-hidden="true" />
        <span>
          El stock se descuenta al confirmar la venta. Guardar como borrador o
          pendiente no reserva ni mueve inventario.
        </span>
      </div>

      <div className="form-grid form-grid--three">
        <div className="field">
          <label htmlFor="sale-status">Estado inicial</label>
          <select
            id="sale-status"
            value={form.status}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                status: event.target.value as SaleFormState['status'],
              }))
            }
          >
            <option value="DRAFT">Borrador</option>
            <option value="PENDING">Pendiente</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="sale-tutor">{labels.tutor}</label>
          <select
            id="sale-tutor"
            value={form.tutorId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                petId: '',
                tutorId: event.target.value,
              }))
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
          <label htmlFor="sale-pet">{labels.pet}</label>
          <select
            id="sale-pet"
            value={form.petId}
            onChange={(event) =>
              setForm((current) => ({ ...current, petId: event.target.value }))
            }
          >
            <option value="">Sin asociar</option>
            {petsForTutor.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid form-grid--three">
        <TextInput
          label="Cliente snapshot"
          name="customerName"
          setState={setForm}
          state={form}
        />
        <TextInput
          label="Telefono snapshot"
          name="customerPhone"
          setState={setForm}
          state={form}
        />
        <TextInput
          label="Mascota/sujeto snapshot"
          name="subjectName"
          setState={setForm}
          state={form}
        />
      </div>

      <section className="quote-form-items">
        <div className="quote-section__heading">
          <div>
            <h3>Items</h3>
            <p>El backend calcula el total final al guardar.</p>
          </div>
          <strong>{formatMoney(totalPreview, currencyCode)}</strong>
        </div>

        <div className="quote-line-editor">
          {items.map((item, index) => (
            <SaleLineEditor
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
            onClick={() =>
              setItems((current) => [...current, newServiceLine(activeServices)])
            }
          >
            <Plus size={17} aria-hidden="true" />
            Agregar servicio
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() =>
              setItems((current) => [...current, newProductLine(activeProducts)])
            }
          >
            <Plus size={17} aria-hidden="true" />
            Agregar producto
          </button>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => setItems((current) => [...current, newManualLine()])}
          >
            <Plus size={17} aria-hidden="true" />
            Agregar manual
          </button>
        </div>
      </section>

      {canEditDiscount ? (
        <section className="quote-form-totals">
          <div className="field">
            <label htmlFor="sale-discount">Descuento (monto fijo)</label>
            <input
              id="sale-discount"
              inputMode="decimal"
              min="0"
              step="0.01"
              type="number"
              aria-describedby="sale-discount-hint"
              value={form.discount}
              onChange={(event) =>
                setForm((current) => ({ ...current, discount: event.target.value }))
              }
            />
            <small id="sale-discount-hint">No puede superar el subtotal.</small>
          </div>
          <div className="quote-total-box">
            <span>Subtotal</span>
            <strong>{formatMoney(totalPreview, currencyCode)}</strong>
            <span>Descuento</span>
            <strong>{formatMoney(-discountPreviewCents, currencyCode)}</strong>
            <span>Total</span>
            <strong>{formatMoney(totalPreview - discountPreviewCents, currencyCode)}</strong>
          </div>
        </section>
      ) : null}

      <div className="field">
        <label htmlFor="sale-notes">Nota interna opcional</label>
        <textarea
          id="sale-notes"
          rows={4}
          value={form.notes}
          onChange={(event) =>
            setForm((current) => ({ ...current, notes: event.target.value }))
          }
        />
      </div>

      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar la venta." />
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
          Guardar venta
        </button>
      </div>
    </form>
  );
}

function SaleLineEditor({
  index,
  item,
  onChange,
  onRemove,
  products,
  services,
}: {
  index: number;
  item: SaleLineDraft;
  onChange: (item: SaleLineDraft) => void;
  onRemove: () => void;
  products: Product[];
  services: Service[];
}) {
  const selectedService = services.find((service) => service.id === item.serviceId);
  const selectedProduct = products.find((product) => product.id === item.productId);
  const filteredProducts = filterProducts(products, item.productSearch);

  return (
    <div className="quote-line-row sale-line-row">
      <div className="field">
        <label htmlFor={`sale-item-type-${item.id}`}>Tipo</label>
        <select
          id={`sale-item-type-${item.id}`}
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
          <label htmlFor={`sale-service-${item.id}`}>Servicio</label>
          <select
            id={`sale-service-${item.id}`}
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
          <label htmlFor={`sale-product-search-${item.id}`}>Producto</label>
          <input
            id={`sale-product-search-${item.id}`}
            list={`sale-products-${item.id}`}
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
          <datalist id={`sale-products-${item.id}`}>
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
          <label htmlFor={`sale-description-${item.id}`}>Descripcion</label>
          <input
            id={`sale-description-${item.id}`}
            value={item.description}
            onChange={(event) =>
              onChange({ ...item, description: event.target.value })
            }
          />
        </div>
      )}

      <div className="field">
        <label htmlFor={`sale-quantity-${item.id}`}>Cantidad</label>
        <input
          id={`sale-quantity-${item.id}`}
          inputMode="decimal"
          min="0.001"
          step="0.001"
          type="number"
          value={item.quantity}
          onChange={(event) => onChange({ ...item, quantity: event.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor={`sale-price-${item.id}`}>Precio</label>
        <input
          id={`sale-price-${item.id}`}
          disabled={item.itemType !== 'MANUAL'}
          inputMode="decimal"
          min="0"
          step="0.01"
          type="number"
          value={
            item.itemType === 'SERVICE'
              ? String((selectedService?.priceCents ?? 0) / 100)
              : item.itemType === 'PRODUCT'
                ? String((selectedProduct?.salePriceCents ?? 0) / 100)
                : item.unitPrice
          }
          onChange={(event) => onChange({ ...item, unitPrice: event.target.value })}
        />
      </div>

      <div className="quote-line-row__total">
        <span>Total</span>
        <strong>
          {formatMoney(previewLineTotal(item, services, products), 'CLP')}
        </strong>
      </div>

      {item.itemType === 'PRODUCT' ? (
        <div className="quote-line-row__info">
          <span>
            {selectedProduct
              ? productUnitLabels[selectedProduct.unitOfMeasure]
              : 'Unidad no seleccionada'}
          </span>
          <span>
            Stock: {selectedProduct ? formatQuantity(selectedProduct.currentStock) : '0'}
          </span>
          <span>
            {selectedProduct?.controlsStock
              ? 'Se descuenta al confirmar'
              : 'Sin control de stock'}
          </span>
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

function ConfirmSaleSummary({
  currencyCode,
  error,
  isSaving,
  onCancel,
  onConfirm,
  sale,
}: {
  currencyCode: string;
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  sale: SaleDetail;
}) {
  const stockItems = sale.items.filter(
    (item) => item.stockHandling === 'SALE_MOVES_STOCK',
  );

  return (
    <div className="resource-form">
      <div className="quote-meta-grid">
        <InfoTile label="Total venta" value={formatMoney(sale.totalCents, currencyCode)} />
        <InfoTile label="Items" value={String(sale.items.length)} />
      </div>
      <div className="sensitive-note">
        <Barcode size={18} aria-hidden="true" />
        {stockItems.length > 0 ? (
          <span>
            Esta venta descontara stock de {stockItems.length}{' '}
            {stockItems.length === 1 ? 'producto' : 'productos'}:{' '}
            {stockItems
              .map((item) => `${item.productNameSnapshot ?? item.description} (${item.quantity})`)
              .join(', ')}
            .
          </span>
        ) : (
          <span>Esta venta no mueve stock.</span>
        )}
      </div>
      {error ? (
        <FormAlert error={error} fallback="No se pudo confirmar la venta." />
      ) : null}
      <div className="form-actions">
        <button className="button button--secondary" type="button" onClick={onCancel}>
          Volver
        </button>
        <button
          className="button button--primary"
          type="button"
          disabled={isSaving}
          onClick={onConfirm}
        >
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={17} aria-hidden="true" />
          )}
          Confirmar venta
        </button>
      </div>
    </div>
  );
}

function SaleDiscountForm({
  currencyCode,
  error,
  isSaving,
  onCancel,
  onSubmit,
  sale,
}: {
  currencyCode: string;
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (discountCents: number) => void;
  sale: SaleDetail;
}) {
  const [discount, setDiscount] = useState(String(sale.discountCents / 100));
  const [formError, setFormError] = useState<string | null>(null);
  const discountCents = parseDiscountCents(discount);
  const { confirmDiscard } = useUnsavedChanges(
    discountCents !== sale.discountCents,
  );
  const previewTotal = sale.subtotalCents - (discountCents ?? 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (discountCents === null) {
      setFormError('El descuento debe ser un monto igual o mayor que cero.');
      return;
    }
    if (discountCents > sale.subtotalCents) {
      setFormError('El descuento no puede superar el subtotal.');
      return;
    }
    if (previewTotal < sale.paidCents) {
      setFormError('El total no puede quedar por debajo de lo ya pagado.');
      return;
    }
    onSubmit(discountCents);
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="sale-discount-edit">Descuento (monto fijo)</label>
        <input
          id="sale-discount-edit"
          inputMode="decimal"
          min="0"
          step="0.01"
          type="number"
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
        />
      </div>
      <div className="quote-meta-grid">
        <InfoTile label="Subtotal" value={formatMoney(sale.subtotalCents, currencyCode)} />
        <InfoTile label="Nuevo total" value={formatMoney(Math.max(previewTotal, 0), currencyCode)} />
        <InfoTile label="Pagado" value={formatMoney(sale.paidCents, currencyCode)} />
      </div>
      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el descuento." />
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

function ReasonForm({
  error,
  isSaving,
  mode,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  mode: 'cancel' | 'void';
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(reason.trim().length > 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!reason.trim()) {
      setFormError('Ingresa el motivo obligatorio.');
      return;
    }
    onSubmit(reason.trim());
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="sale-reason">Motivo obligatorio</label>
        <textarea
          id="sale-reason"
          rows={5}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="sensitive-note">
        <RotateCcw size={18} aria-hidden="true" />
        <span>
          {mode === 'void'
            ? 'Anular una venta confirmada delega la reversa de stock al backend.'
            : 'Cancelar borrador o pendiente no mueve inventario.'}
        </span>
      </div>
      {formError ? (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      ) : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el motivo." />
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
          className={mode === 'void' ? 'button button--danger' : 'button button--primary'}
          type="submit"
          disabled={isSaving}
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

function TextInput({
  label,
  name,
  setState,
  state,
}: {
  label: string;
  name: keyof Pick<
    SaleFormState,
    'customerName' | 'customerPhone' | 'subjectName'
  >;
  setState: Dispatch<SetStateAction<SaleFormState>>;
  state: SaleFormState;
}) {
  const id = `sale-${name}`;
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

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="work-session-info-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getSalePaymentState(sale: Pick<SaleSummary, 'balanceCents' | 'hasVoidedPayments' | 'paidCents' | 'totalCents'>) {
  if (sale.hasVoidedPayments) {
    return { label: 'Con pagos anulados', tone: 'voided' };
  }

  if (sale.totalCents > 0 && sale.balanceCents === 0) {
    return { label: 'Pagada', tone: 'active' };
  }

  if (sale.paidCents > 0) {
    return { label: 'Pago parcial', tone: 'pending' };
  }

  return { label: 'Sin pago', tone: 'inactive' };
}

function summarizeReference(reference: string | null) {
  const trimmedReference = reference?.trim();
  if (!trimmedReference) {
    return 'Sin referencia';
  }

  return trimmedReference.length > 48
    ? `${trimmedReference.slice(0, 45)}...`
    : trimmedReference;
}

function summarizeSales(sales: SaleSummary[]) {
  const summary = saleStatuses.reduce(
    (current, status) => ({
      ...current,
      [status]: { count: 0, totalCents: 0 },
    }),
    {} as Record<SaleStatus, { count: number; totalCents: number }>,
  );

  for (const sale of sales) {
    summary[sale.status].count += 1;
    summary[sale.status].totalCents += sale.totalCents;
  }

  return summary;
}

function newServiceLine(
  services: Service[],
  id: string = crypto.randomUUID(),
): SaleLineDraft {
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
): SaleLineDraft {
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

function newManualLine(id: string = crypto.randomUUID()): SaleLineDraft {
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

function toSaleItemInputs(
  items: SaleLineDraft[],
  services: Service[],
  products: Product[],
): SaleItemInput[] | null {
  const parsedItems: SaleItemInput[] = [];

  for (const [index, item] of items.entries()) {
    const quantity = Number(item.quantity);
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !hasAtMostThreeDecimals(item.quantity)
    ) {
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
  item: SaleLineDraft,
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

function getItemTypeLabel(itemType: SaleItemInput['itemType']) {
  if (itemType === 'SERVICE') {
    return 'Servicio';
  }
  if (itemType === 'PRODUCT') {
    return 'Producto';
  }
  return 'Manual';
}

function hasAtMostThreeDecimals(value: string) {
  const [, decimals = ''] = value.split('.');
  return decimals.length <= 3;
}

function containsLongCardLikeNumber(value: string) {
  return /\d(?:[\s-]?\d){12,}/.test(value);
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

async function invalidateSales(
  queryClient: ReturnType<typeof useQueryClient>,
  saleId: string | null,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['sales'] }),
    saleId
      ? queryClient.invalidateQueries({ queryKey: ['sale'] })
      : Promise.resolve(),
    saleId
      ? queryClient.invalidateQueries({ queryKey: ['sale-payments'] })
      : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['products'] }),
    queryClient.invalidateQueries({ queryKey: ['products', 'sale-lookup'] }),
    queryClient.invalidateQueries({ queryKey: ['inventory-summary'] }),
    queryClient.invalidateQueries({ queryKey: ['quotes'] }),
    queryClient.invalidateQueries({ queryKey: ['work-sessions'] }),
    queryClient.invalidateQueries({ queryKey: ['activity', 'SALE'] }),
    queryClient.invalidateQueries({ queryKey: ['activity', 'PRODUCT'] }),
  ]);
}
