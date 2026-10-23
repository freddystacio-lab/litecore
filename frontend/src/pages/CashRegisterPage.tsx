import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  WalletCards,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  closeCashSession,
  createCashMovement,
  getCashSessionReport,
  getCurrentCashSession,
  listCashSessions,
  listProfessionals,
  openCashSession,
  voidCashMovement,
  type CashMovement,
  type CashMovementType,
  type CashSessionReport,
  type CashSessionStatus,
  type CashSessionSummary,
  type CloseCashSessionInput,
  type CreateCashMovementInput,
  type OpenCashSessionInput,
  type PaymentMethod,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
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
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const cashSessionStatusLabels: Record<CashSessionStatus, string> = {
  CLOSED: 'Cerrada',
  OPEN: 'Abierta',
};

const cashMovementTypeLabels: Record<CashMovementType, string> = {
  ADMIN_CORRECTION_IN: 'Correccion ingreso',
  ADMIN_CORRECTION_OUT: 'Correccion egreso',
  ADMIN_IN: 'Ingreso administrativo',
  ADMIN_OUT: 'Retiro administrativo',
  PETTY_CASH_EXPENSE: 'Gasto menor',
};

const movementTypes = Object.keys(
  cashMovementTypeLabels,
) as CashMovementType[];

const paymentMethodLabels: Record<PaymentMethod, string> = {
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
  CASH: 'Efectivo',
  OTHER: 'Otro',
};

type VoidMovementDialogState = {
  movement: CashMovement;
};

export function CashRegisterPage() {
  const auth = useAuth();
  const { settingsQuery } = useBusinessLabels();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const isAdmin = auth.session?.user.role === 'ADMIN';
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const openDialog = useDialogPresence<true>();
  const movementDialog = useDialogPresence<true>();
  const closeDialog = useDialogPresence<true>();
  const voidMovementDialog = useDialogPresence<VoidMovementDialogState>();

  const currentQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getCurrentCashSession(token!),
    queryKey: ['cash-session-current', token],
  });

  const sessionsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listCashSessions(token!),
    queryKey: ['cash-sessions', token],
  });

  const selectedReportQuery = useQuery({
    enabled: Boolean(token && selectedId),
    queryFn: () => getCashSessionReport(token!, selectedId!),
    queryKey: ['cash-session-report', token, selectedId],
  });

  // The cash API only returns user IDs; names come from the active internal
  // users list (readable by ADMIN and STAFF).
  const usersQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProfessionals(token!),
    queryKey: ['users', 'professionals', token],
  });

  // An open session has no stored expected cash yet; the report computes it.
  const currentSessionId = currentQuery.data?.id ?? null;
  const currentReportQuery = useQuery({
    enabled: Boolean(token && currentSessionId),
    queryFn: () => getCashSessionReport(token!, currentSessionId!),
    queryKey: ['cash-session-report', token, currentSessionId],
  });

  const openMutation = useMutation({
    mutationFn: (input: OpenCashSessionInput) => openCashSession(token!, input),
    onSuccess: async (session) => {
      openDialog.close();
      setSelectedId(session.id);
      await invalidateCashRegister(queryClient, session.id);
    },
  });

  const movementMutation = useMutation({
    mutationFn: (input: CreateCashMovementInput) =>
      createCashMovement(token!, selectedId!, input),
    onSuccess: async (movement) => {
      movementDialog.close();
      await invalidateCashRegister(queryClient, movement.cashSessionId);
    },
  });

  const voidMovementMutation = useMutation({
    mutationFn: (input: { movement: CashMovement; reason: string }) =>
      voidCashMovement(token!, input.movement.id, input.reason),
    onSuccess: async (movement) => {
      voidMovementDialog.close();
      await invalidateCashRegister(queryClient, movement.cashSessionId);
    },
  });

  const closeMutation = useMutation({
    mutationFn: (input: CloseCashSessionInput) =>
      closeCashSession(token!, selectedId!, input),
    onSuccess: async (report) => {
      closeDialog.close();
      setSelectedId(report.id);
      await invalidateCashRegister(queryClient, report.id);
    },
  });

  useRedirectOnUnauthorized(currentQuery.error);
  useRedirectOnUnauthorized(sessionsQuery.error);
  useRedirectOnUnauthorized(selectedReportQuery.error);
  useRedirectOnUnauthorized(openMutation.error);
  useRedirectOnUnauthorized(movementMutation.error);
  useRedirectOnUnauthorized(voidMovementMutation.error);
  useRedirectOnUnauthorized(closeMutation.error);

  const sessions = sessionsQuery.data ?? [];
  const selectedReport = selectedReportQuery.data;
  const currentSession = currentQuery.data ?? null;
  const userNames = new Map(
    (usersQuery.data ?? []).map((user) => [user.id, user.name]),
  );
  const currentUser = auth.session?.user;
  const resolveUserName = (userId: string | null) => {
    if (!userId) {
      return 'No registrado';
    }
    if (currentUser && currentUser.id === userId) {
      return currentUser.name;
    }
    return userNames.get(userId) ?? 'Usuario inactivo';
  };
  const currencyCode =
    settingsQuery.data?.localization.currencyCode ??
    'CLP';
  const isRefreshing =
    currentQuery.isFetching ||
    sessionsQuery.isFetching ||
    selectedReportQuery.isFetching;

  useEffect(() => {
    if (currentSession?.id && !selectedId) {
      setSelectedId(currentSession.id);
      return;
    }

    if (!selectedId && sessions.length > 0) {
      setSelectedId(sessions[0].id);
    }
  }, [currentSession?.id, selectedId, sessions]);

  useEffect(() => {
    if (
      selectedId &&
      !sessionsQuery.isFetching &&
      sessions.length > 0 &&
      !sessions.some((session) => session.id === selectedId)
    ) {
      setSelectedId(currentSession?.id ?? sessions[0].id);
    }
  }, [currentSession?.id, selectedId, sessions, sessionsQuery.isFetching]);

  return (
    <div className="resource-page cash-register-page">
      <section className="page-heading">
        <div>
          <p>Gestion comercial</p>
          <h1>Caja</h1>
        </div>
        <div className="page-heading__actions">
          {isAdmin && !currentSession ? (
            <button
              className="button button--primary"
              type="button"
              onClick={() => {
                openMutation.reset();
                openDialog.open(true);
              }}
            >
              <Plus size={17} aria-hidden="true" />
              Abrir caja
            </button>
          ) : null}
          <button
            className="button button--secondary"
            type="button"
            onClick={() => void refreshCashRegister()}
          >
            {isRefreshing ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <RefreshCw size={17} aria-hidden="true" />
            )}
            Refrescar
          </button>
        </div>
      </section>

      <div className="permission-note" role="status">
        <WalletCards size={17} aria-hidden="true" />
        <span>
          Caja interna para pagos y movimientos administrativos. No emite
          documento tributario ni procesa pasarelas.
        </span>
      </div>

      {currentQuery.isLoading || sessionsQuery.isLoading ? (
        <LoadingState label="Cargando caja" />
      ) : currentQuery.isError ? (
        <ErrorState
          error={currentQuery.error}
          fallback="No se pudo cargar la caja actual."
          onRetry={() => void currentQuery.refetch()}
        />
      ) : sessionsQuery.isError ? (
        <ErrorState
          error={sessionsQuery.error}
          fallback="No se pudo cargar el historial de cajas."
          onRetry={() => void sessionsQuery.refetch()}
        />
      ) : (
        <>
          <CurrentCashPanel
            currencyCode={currencyCode}
            currentExpectedCashCents={
              currentReportQuery.data?.currentExpectedCashCents ?? null
            }
            currentSession={currentSession}
            isAdmin={isAdmin}
            resolveUserName={resolveUserName}
            onOpen={() => {
              openMutation.reset();
              openDialog.open(true);
            }}
          />

          <section className="resource-panel">
            <div className="resource-toolbar">
              <div className="toolbar-summary">
                <strong>{sessions.length}</strong>
                <span>cajas visibles</span>
              </div>
              {selectedReport ? (
                <span
                  className={`status-chip status-chip--${selectedReport.status.toLowerCase()}`}
                >
                  {cashSessionStatusLabels[selectedReport.status]}
                </span>
              ) : null}
            </div>

            {selectedId && selectedReportQuery.isLoading ? (
              <LoadingState label="Cargando reporte de caja" />
            ) : selectedReportQuery.isError ? (
              <ErrorState
                error={selectedReportQuery.error}
                fallback="No se pudo cargar el reporte de caja."
                onRetry={() => void selectedReportQuery.refetch()}
              />
            ) : selectedReport ? (
              <CashSessionReportView
                actionError={
                  movementMutation.error ||
                  voidMovementMutation.error ||
                  closeMutation.error
                }
                currencyCode={currencyCode}
                isAdmin={isAdmin}
                resolveUserName={resolveUserName}
                isMutating={
                  movementMutation.isPending ||
                  voidMovementMutation.isPending ||
                  closeMutation.isPending
                }
                report={selectedReport}
                onClose={() => {
                  closeMutation.reset();
                  closeDialog.open(true);
                }}
                onMovement={() => {
                  movementMutation.reset();
                  movementDialog.open(true);
                }}
                onVoidMovement={(movement) => {
                  voidMovementMutation.reset();
                  voidMovementDialog.open({ movement });
                }}
              />
            ) : (
              <EmptyState title="Selecciona una caja">
                El reporte de caja aparecera aqui.
              </EmptyState>
            )}
          </section>

          <CashHistory
            currencyCode={currencyCode}
            resolveUserName={resolveUserName}
            onSelect={setSelectedId}
            selectedId={selectedId}
            sessions={sessions}
          />
        </>
      )}

      {openDialog.value ? (
        <ResourceDialog
          title="Abrir caja"
          subtitle="Declara el fondo inicial contado antes de registrar pagos."
          isClosing={openDialog.isClosing}
          onClose={openDialog.close}
        >
          <OpenCashSessionForm
            error={openMutation.error}
            isSaving={openMutation.isPending}
            onCancel={openDialog.close}
            onSubmit={(input) => openMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {movementDialog.value && selectedReport ? (
        <ResourceDialog
          title="Registrar movimiento"
          subtitle="Movimiento administrativo de caja; no modifica ventas ni inventario."
          isClosing={movementDialog.isClosing}
          onClose={movementDialog.close}
        >
          <CashMovementForm
            error={movementMutation.error}
            isSaving={movementMutation.isPending}
            onCancel={movementDialog.close}
            onSubmit={(input) => movementMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {voidMovementDialog.value ? (
        <ResourceDialog
          title="Anular movimiento"
          subtitle="La anulacion deja trazabilidad y excluye el movimiento del esperado."
          isClosing={voidMovementDialog.isClosing}
          onClose={voidMovementDialog.close}
        >
          <VoidCashMovementForm
            error={voidMovementMutation.error}
            isSaving={voidMovementMutation.isPending}
            movement={voidMovementDialog.value.movement}
            onCancel={voidMovementDialog.close}
            onSubmit={(reason) =>
              voidMovementMutation.mutate({
                movement: voidMovementDialog.value!.movement,
                reason,
              })
            }
          />
        </ResourceDialog>
      ) : null}

      {closeDialog.value && selectedReport ? (
        <ResourceDialog
          title="Cerrar caja"
          subtitle="Ingresa el efectivo contado; el backend calcula y guarda el cierre."
          isClosing={closeDialog.isClosing}
          onClose={closeDialog.close}
        >
          <CloseCashSessionForm
            currencyCode={currencyCode}
            error={closeMutation.error}
            isSaving={closeMutation.isPending}
            report={selectedReport}
            onCancel={closeDialog.close}
            onSubmit={(input) => closeMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );

  async function refreshCashRegister() {
    await Promise.all([
      currentQuery.refetch(),
      sessionsQuery.refetch(),
      selectedId ? selectedReportQuery.refetch() : Promise.resolve(),
    ]);
  }
}

function CurrentCashPanel({
  currencyCode,
  currentExpectedCashCents,
  currentSession,
  isAdmin,
  onOpen,
  resolveUserName,
}: {
  currencyCode: string;
  currentExpectedCashCents: number | null;
  currentSession: CashSessionSummary | null;
  isAdmin: boolean;
  onOpen: () => void;
  resolveUserName: (userId: string | null) => string;
}) {
  if (!currentSession) {
    return (
      <section className="resource-panel">
        <EmptyState
          title="No hay caja abierta"
          action={
            isAdmin ? (
              <button
                className="button button--primary"
                type="button"
                onClick={onOpen}
              >
                <Plus size={17} aria-hidden="true" />
                Abrir caja
              </button>
            ) : undefined
          }
        >
          {isAdmin
            ? 'Abre una caja para poder registrar pagos y movimientos del turno.'
            : 'Un administrador debe abrir caja para poder cobrar.'}
        </EmptyState>
      </section>
    );
  }

  return (
    <section className="cash-register-summary" aria-label="Caja actual">
      <InfoTile
        label="Estado"
        value={cashSessionStatusLabels[currentSession.status]}
        detail={formatDateTime(currentSession.openedAt)}
      />
      <InfoTile
        label="Fondo inicial"
        value={formatMoney(currentSession.openingFloatCents, currencyCode)}
      />
      <InfoTile
        label="Efectivo esperado"
        value={
          currentExpectedCashCents === null
            ? 'Calculando...'
            : formatMoney(currentExpectedCashCents, currencyCode)
        }
      />
      <InfoTile
        label="Abierta por"
        value={resolveUserName(currentSession.openedById)}
      />
    </section>
  );
}

function CashSessionReportView({
  actionError,
  currencyCode,
  isAdmin,
  isMutating,
  onClose,
  onMovement,
  onVoidMovement,
  report,
  resolveUserName,
}: {
  actionError: unknown;
  currencyCode: string;
  isAdmin: boolean;
  isMutating: boolean;
  onClose: () => void;
  onMovement: () => void;
  onVoidMovement: (movement: CashMovement) => void;
  report: CashSessionReport;
  resolveUserName: (userId: string | null) => string;
}) {
  const isOpen = report.status === 'OPEN';

  return (
    <article className="cash-report">
      <header className="quote-detail__header">
        <div>
          <span className={`status-chip status-chip--${report.status.toLowerCase()}`}>
            {cashSessionStatusLabels[report.status]}
          </span>
          <h2>Caja del {formatDateTime(report.openedAt)}</h2>
          <p>
            Apertura por {resolveUserName(report.openedById)}
            {report.closedAt ? ` - Cierre ${formatDateTime(report.closedAt)}` : ''}
          </p>
        </div>
        <div className="quote-detail__actions">
          {isOpen && isAdmin ? (
            <>
              <button
                className="button button--secondary"
                type="button"
                disabled={isMutating}
                onClick={onMovement}
              >
                <Plus size={17} aria-hidden="true" />
                Registrar movimiento
              </button>
              <button
                className="button button--primary"
                type="button"
                disabled={isMutating}
                onClick={onClose}
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                Cerrar caja
              </button>
            </>
          ) : null}
        </div>
      </header>

      <div className="quote-meta-grid">
        <InfoTile
          label="Fondo inicial"
          value={formatMoney(report.openingFloatCents, currencyCode)}
        />
        <InfoTile
          label="Pagos efectivo"
          value={formatMoney(report.cashPaymentsCents, currencyCode)}
        />
        <InfoTile
          label="Movimientos netos"
          value={formatMoney(report.movementTotals.netActiveCents, currencyCode)}
        />
        <InfoTile
          label="Efectivo esperado"
          value={formatMoney(report.currentExpectedCashCents, currencyCode)}
        />
      </div>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Pagos por metodo</h3>
            <p>Solo efectivo suma al conteo fisico esperado.</p>
          </div>
        </div>
        <PaymentMethodTotalsTable
          currencyCode={currencyCode}
          totals={report.paymentMethodTotals}
        />
      </section>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Movimientos administrativos</h3>
            <p>Ingresos, retiros, gastos menores y correcciones del turno.</p>
          </div>
        </div>
        <CashMovementTable
          currencyCode={currencyCode}
          isAdmin={isAdmin}
          isOpen={isOpen}
          movements={report.movements}
          onVoidMovement={onVoidMovement}
        />
      </section>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Pagos vinculados</h3>
            <p>Referencias de pago no se muestran en este reporte.</p>
          </div>
        </div>
        <CashPaymentsTable
          currencyCode={currencyCode}
          payments={report.payments}
        />
      </section>

      {report.status === 'CLOSED' ? (
        <section className="quote-section">
          <div className="quote-meta-grid">
            <InfoTile
              label="Esperado al cierre"
              value={formatMoney(
                report.expectedCashCents ?? report.currentExpectedCashCents,
                currencyCode,
              )}
            />
            <InfoTile
              label="Contado"
              value={formatMoney(report.countedCashCents ?? 0, currencyCode)}
            />
            <InfoTile
              label="Diferencia"
              value={formatMoney(report.differenceCents ?? 0, currencyCode)}
            />
            <InfoTile
              label="Cerrada por"
              value={resolveUserName(report.closedById)}
            />
          </div>
          <div className="permission-note">
            <Ban size={17} aria-hidden="true" />
            <span>
              Caja cerrada. Pagos o movimientos posteriores requieren una nueva
              caja abierta.
            </span>
          </div>
          {report.closingNote ? (
            <p className="cash-report__note">
              Nota de cierre: {truncateText(report.closingNote, 140)}
            </p>
          ) : null}
        </section>
      ) : null}

      {!isAdmin && isOpen ? (
        <div className="permission-note">
          <ShieldAlert size={17} aria-hidden="true" />
          <span>STAFF puede consultar caja, pero abrir, cerrar y mover queda reservado para ADMIN.</span>
        </div>
      ) : null}

      {actionError ? (
        <FormAlert error={actionError} fallback="No se pudo ejecutar la accion." />
      ) : null}
    </article>
  );
}

function PaymentMethodTotalsTable({
  currencyCode,
  totals,
}: {
  currencyCode: string;
  totals: CashSessionReport['paymentMethodTotals'];
}) {
  return (
    <div className="table-wrap">
      <table className="data-table cash-register-table">
        <thead>
          <tr>
            <th>Metodo</th>
            <th>Activos</th>
            <th>Monto activo</th>
            <th>Anulados</th>
            <th>Monto anulado</th>
          </tr>
        </thead>
        <tbody>
          {totals.map((total) => (
            <tr key={total.method}>
              <td>{paymentMethodLabels[total.method]}</td>
              <td>{total.activeCount}</td>
              <td>{formatMoney(total.activeAmountCents, currencyCode)}</td>
              <td>{total.voidedCount}</td>
              <td>{formatMoney(total.voidedAmountCents, currencyCode)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CashMovementTable({
  currencyCode,
  isAdmin,
  isOpen,
  movements,
  onVoidMovement,
}: {
  currencyCode: string;
  isAdmin: boolean;
  isOpen: boolean;
  movements: CashMovement[];
  onVoidMovement: (movement: CashMovement) => void;
}) {
  if (movements.length === 0) {
    return (
      <EmptyState title="Sin movimientos administrativos">
        Los ingresos, retiros o gastos menores se listaran aqui.
      </EmptyState>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table cash-register-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Monto</th>
            <th>Motivo</th>
            <th>Estado</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => {
            const canVoid = isAdmin && isOpen && !movement.isVoided;
            return (
              <tr key={movement.id}>
                <td>{formatDateTime(movement.occurredAt)}</td>
                <td>{cashMovementTypeLabels[movement.type]}</td>
                <td>{formatMoney(movement.amountCents, currencyCode)}</td>
                <td>
                  <span>{truncateText(movement.reason, 80)}</span>
                  {movement.notes ? (
                    <small>Nota: {truncateText(movement.notes, 72)}</small>
                  ) : null}
                </td>
                <td>
                  <span
                    className={`status-chip status-chip--${
                      movement.isVoided ? 'voided' : 'active'
                    }`}
                  >
                    {movement.isVoided ? 'Anulado' : 'Activo'}
                  </span>
                  {movement.voidedAt ? (
                    <small>{formatDateTime(movement.voidedAt)}</small>
                  ) : null}
                </td>
                <td>
                  {canVoid ? (
                    <button
                      className="button button--secondary"
                      type="button"
                      onClick={() => onVoidMovement(movement)}
                    >
                      <RotateCcw size={17} aria-hidden="true" />
                      Anular
                    </button>
                  ) : (
                    <span className="field-hint">
                      {movement.isVoided || !isOpen ? 'Sin accion' : 'Solo ADMIN'}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CashPaymentsTable({
  currencyCode,
  payments,
}: {
  currencyCode: string;
  payments: CashSessionReport['payments'];
}) {
  if (payments.length === 0) {
    return (
      <EmptyState title="Sin pagos vinculados">
        Los pagos registrados mientras la caja esta abierta apareceran aqui.
      </EmptyState>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table cash-register-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Venta</th>
            <th>Metodo</th>
            <th>Monto</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td>{formatDateTime(payment.receivedAt)}</td>
              <td>{payment.saleNumber}</td>
              <td>{paymentMethodLabels[payment.method]}</td>
              <td>{formatMoney(payment.amountCents, currencyCode)}</td>
              <td>
                <span
                  className={`status-chip status-chip--${
                    payment.isVoided ? 'voided' : 'active'
                  }`}
                >
                  {payment.isVoided ? 'Anulado' : 'Activo'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CashHistory({
  currencyCode,
  onSelect,
  resolveUserName,
  selectedId,
  sessions,
}: {
  currencyCode: string;
  onSelect: (id: string) => void;
  resolveUserName: (userId: string | null) => string;
  selectedId: string | null;
  sessions: CashSessionSummary[];
}) {
  return (
    <section className="resource-panel">
      <div className="resource-toolbar">
        <div className="toolbar-summary">
          <strong>Historial</strong>
          <span>ultimas cajas</span>
        </div>
      </div>
      {sessions.length === 0 ? (
        <EmptyState title="Sin historial de cajas">
          Cuando abras o cierres una caja, aparecera en esta lista.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="data-table cash-history-table">
            <thead>
              <tr>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>Estado</th>
                <th>Esperado</th>
                <th>Contado</th>
                <th>Diferencia</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr
                  key={session.id}
                  className={
                    selectedId === session.id ? 'data-table__row--active' : ''
                  }
                >
                  <td>
                    <span>{formatDateTime(session.openedAt)}</span>
                    <small>{resolveUserName(session.openedById)}</small>
                  </td>
                  <td>
                    {session.closedAt ? (
                      <>
                        <span>{formatDateTime(session.closedAt)}</span>
                        <small>{resolveUserName(session.closedById)}</small>
                      </>
                    ) : (
                      'No cerrada'
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-chip status-chip--${session.status.toLowerCase()}`}
                    >
                      {cashSessionStatusLabels[session.status]}
                    </span>
                  </td>
                  <td>
                    {session.expectedCashCents === null
                      ? 'En curso'
                      : formatMoney(session.expectedCashCents, currencyCode)}
                  </td>
                  <td>
                    {session.countedCashCents === null
                      ? 'No contado'
                      : formatMoney(session.countedCashCents, currencyCode)}
                  </td>
                  <td>
                    {session.differenceCents === null
                      ? 'No aplica'
                      : formatMoney(session.differenceCents, currencyCode)}
                  </td>
                  <td>
                    <button
                      className="button button--secondary"
                      type="button"
                      onClick={() => onSelect(session.id)}
                    >
                      <Eye size={17} aria-hidden="true" />
                      Ver reporte
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function OpenCashSessionForm({
  error,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: OpenCashSessionInput) => void;
}) {
  const [openingFloat, setOpeningFloat] = useState('0');
  const [openingNote, setOpeningNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(
    openingFloat.trim() !== '0' || openingNote.trim().length > 0,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const openingFloatCents = parseMoneyToCents(openingFloat);

    if (openingFloatCents === null || openingFloatCents < 0) {
      setFormError('Ingresa un fondo inicial valido, igual o mayor a cero.');
      return;
    }

    onSubmit({
      openingFloatCents,
      openingNote: toNullableString(openingNote),
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="cash-opening-float">Fondo inicial</label>
        <input
          id="cash-opening-float"
          inputMode="decimal"
          min="0"
          step="0.01"
          type="number"
          value={openingFloat}
          onChange={(event) => setOpeningFloat(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="cash-opening-note">Observacion opcional</label>
        <textarea
          id="cash-opening-note"
          maxLength={500}
          rows={4}
          value={openingNote}
          onChange={(event) => setOpeningNote(event.target.value)}
        />
      </div>
      {formError ? <div className="form-alert">{formError}</div> : null}
      {error ? <FormAlert error={error} fallback="No se pudo abrir caja." /> : null}
      <FormActions
        danger={false}
        isSaving={isSaving}
        submitLabel="Abrir caja"
        onCancel={() => {
          if (confirmDiscard()) {
            onCancel();
          }
        }}
      />
    </form>
  );
}

function CashMovementForm({
  error,
  isSaving,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: CreateCashMovementInput) => void;
}) {
  const [type, setType] = useState<CashMovementType>('ADMIN_IN');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(
    amount.trim().length > 0 ||
      reason.trim().length > 0 ||
      notes.trim().length > 0 ||
      type !== 'ADMIN_IN',
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const amountCents = parseMoneyToCents(amount);

    if (amountCents === null || amountCents <= 0) {
      setFormError('Ingresa un monto valido mayor a cero.');
      return;
    }

    if (!reason.trim()) {
      setFormError('Ingresa el motivo obligatorio.');
      return;
    }

    onSubmit({
      amountCents,
      notes: toNullableString(notes),
      reason: reason.trim(),
      type,
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="cash-movement-type">Tipo</label>
          <select
            id="cash-movement-type"
            value={type}
            onChange={(event) => setType(event.target.value as CashMovementType)}
          >
            {movementTypes.map((value) => (
              <option key={value} value={value}>
                {cashMovementTypeLabels[value]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cash-movement-amount">Monto</label>
          <input
            id="cash-movement-amount"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="cash-movement-reason">Motivo obligatorio</label>
        <input
          id="cash-movement-reason"
          maxLength={160}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="cash-movement-notes">Nota opcional</label>
        <textarea
          id="cash-movement-notes"
          maxLength={500}
          rows={4}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>
      {formError ? <div className="form-alert">{formError}</div> : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo registrar el movimiento." />
      ) : null}
      <FormActions
        danger={false}
        isSaving={isSaving}
        submitLabel="Registrar movimiento"
        onCancel={() => {
          if (confirmDiscard()) {
            onCancel();
          }
        }}
      />
    </form>
  );
}

function VoidCashMovementForm({
  error,
  isSaving,
  movement,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  isSaving: boolean;
  movement: CashMovement;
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
      <div className="sensitive-note">
        <RotateCcw size={18} aria-hidden="true" />
        <span>
          Movimiento: {cashMovementTypeLabels[movement.type]} por{' '}
          {formatMoney(movement.amountCents, 'CLP')}.
        </span>
      </div>
      <div className="field">
        <label htmlFor="cash-movement-void-reason">Motivo obligatorio</label>
        <textarea
          id="cash-movement-void-reason"
          maxLength={500}
          rows={5}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {formError ? <div className="form-alert">{formError}</div> : null}
      {error ? (
        <FormAlert error={error} fallback="No se pudo anular el movimiento." />
      ) : null}
      <FormActions
        danger
        isSaving={isSaving}
        submitLabel="Anular movimiento"
        onCancel={() => {
          if (confirmDiscard()) {
            onCancel();
          }
        }}
      />
    </form>
  );
}

function CloseCashSessionForm({
  currencyCode,
  error,
  isSaving,
  onCancel,
  onSubmit,
  report,
}: {
  currencyCode: string;
  error: unknown;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: CloseCashSessionInput) => void;
  report: CashSessionReport;
}) {
  const fractionDigits = currencyFractionDigits(currencyCode);
  const defaultCounted = (report.currentExpectedCashCents / 100).toFixed(
    fractionDigits,
  );
  const [countedCash, setCountedCash] = useState(defaultCounted);
  const [closingNote, setClosingNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const countedCashCents = parseMoneyToCents(countedCash);
  const differenceCents =
    countedCashCents === null
      ? null
      : countedCashCents - report.currentExpectedCashCents;
  const { confirmDiscard } = useUnsavedChanges(
    countedCash.trim() !== defaultCounted || closingNote.trim().length > 0,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (countedCashCents === null || countedCashCents < 0) {
      setFormError('Ingresa un efectivo contado valido, igual o mayor a cero.');
      return;
    }

    if (!hasAtMostFractionDigits(countedCash, fractionDigits)) {
      setFormError(
        fractionDigits === 0
          ? 'Ingresa el monto sin decimales.'
          : `Usa hasta ${fractionDigits} decimales.`,
      );
      return;
    }

    if (differenceCents !== 0 && !closingNote.trim()) {
      setFormError('Agrega una nota para explicar la diferencia de caja.');
      return;
    }

    onSubmit({
      closingNote: toNullableString(closingNote),
      countedCashCents,
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="quote-meta-grid">
        <InfoTile
          label="Efectivo esperado"
          value={formatMoney(report.currentExpectedCashCents, currencyCode)}
        />
        <InfoTile
          label="Diferencia previa"
          value={
            differenceCents === null
              ? 'Pendiente'
              : formatMoney(differenceCents, currencyCode)
          }
        />
      </div>
      <div className="field">
        <label htmlFor="cash-close-counted">Efectivo contado</label>
        <input
          id="cash-close-counted"
          inputMode={fractionDigits === 0 ? 'numeric' : 'decimal'}
          min="0"
          step={fractionDigits === 0 ? '1' : (1 / 10 ** fractionDigits).toString()}
          type="number"
          value={countedCash}
          onChange={(event) => setCountedCash(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="cash-close-note">
          Nota {differenceCents !== 0 ? 'obligatoria' : 'opcional'}
        </label>
        <textarea
          id="cash-close-note"
          maxLength={500}
          rows={5}
          value={closingNote}
          onChange={(event) => setClosingNote(event.target.value)}
        />
      </div>
      {formError ? <div className="form-alert">{formError}</div> : null}
      {error ? <FormAlert error={error} fallback="No se pudo cerrar caja." /> : null}
      <FormActions
        danger={false}
        isSaving={isSaving}
        submitLabel="Confirmar cierre"
        onCancel={() => {
          if (confirmDiscard()) {
            onCancel();
          }
        }}
      />
    </form>
  );
}

function FormActions({
  danger,
  isSaving,
  onCancel,
  submitLabel,
}: {
  danger: boolean;
  isSaving: boolean;
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="form-actions">
      <button className="button button--secondary" type="button" onClick={onCancel}>
        <XCircle size={17} aria-hidden="true" />
        Cancelar
      </button>
      <button
        className={`button ${danger ? 'button--danger' : 'button--primary'}`}
        type="submit"
        disabled={isSaving}
      >
        {isSaving ? <Loader2 className="spin" size={17} aria-hidden="true" /> : null}
        {submitLabel}
      </button>
    </div>
  );
}

function InfoTile({
  detail,
  label,
  value,
}: {
  detail?: string;
  label: string;
  value: string;
}) {
  return (
    <div className="work-session-info-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </div>
  );
}

function parseMoneyToCents(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return null;
  }

  return Math.round(amount * 100);
}

// Decimal places the currency uses (CLP: 0, USD: 2).
function currencyFractionDigits(currencyCode: string) {
  try {
    return (
      new Intl.NumberFormat('es-CL', {
        currency: currencyCode,
        style: 'currency',
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

function hasAtMostFractionDigits(value: string, fractionDigits: number) {
  const [, decimals = ''] = value.trim().split('.');
  return decimals.replace(/0+$/, '').length <= fractionDigits;
}

function truncateText(value: string, maxLength: number) {
  const trimmedValue = value.trim();
  return trimmedValue.length > maxLength
    ? `${trimmedValue.slice(0, maxLength - 3)}...`
    : trimmedValue;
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

async function invalidateCashRegister(
  queryClient: ReturnType<typeof useQueryClient>,
  sessionId: string | null,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['cash-session-current'] }),
    queryClient.invalidateQueries({ queryKey: ['cash-sessions'] }),
    sessionId
      ? queryClient.invalidateQueries({ queryKey: ['cash-session-report'] })
      : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['sales'] }),
    queryClient.invalidateQueries({ queryKey: ['sale-payments'] }),
  ]);
}
