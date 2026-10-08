import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Archive,
  Barcode,
  Boxes,
  ClipboardList,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  adjustStock,
  createProduct,
  createProductCategory,
  createStockIn,
  createSupplier,
  deactivateProduct,
  deactivateProductCategory,
  deactivateSupplier,
  getProduct,
  getInventorySummary,
  listProductCategories,
  listProductMovements,
  listProducts,
  listSuppliers,
  updateProduct,
  updateProductCategory,
  updateSupplier,
  type AdjustStockInput,
  type InventoryMovement,
  type InventoryMovementReason,
  type InventorySummary,
  type Product,
  type ProductCategory,
  type ProductCategoryInput,
  type ProductInput,
  type ProductUnitOfMeasure,
  type StockInInput,
  type Supplier,
  type SupplierInput,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { ActivityTimeline } from '../components/ActivityTimeline';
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
  formatDateTime,
  optionalText,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const unitLabels: Record<ProductUnitOfMeasure, string> = {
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

const reasonLabels: Record<InventoryMovementReason, string> = {
  ADMIN_CORRECTION: 'Correccion administrativa',
  DAMAGE: 'Dano',
  EXPIRATION: 'Vencimiento',
  INITIAL_STOCK: 'Stock inicial',
  LOSS: 'Perdida',
  OTHER: 'Otro',
  PHYSICAL_COUNT: 'Conteo fisico',
  PURCHASE: 'Compra',
  REGISTRATION_ERROR: 'Error de registro',
  RETURN: 'Devolucion',
};

const stockInReasons: InventoryMovementReason[] = [
  'PURCHASE',
  'INITIAL_STOCK',
  'RETURN',
  'OTHER',
];

const adjustmentReasons: InventoryMovementReason[] = [
  'PHYSICAL_COUNT',
  'LOSS',
  'DAMAGE',
  'EXPIRATION',
  'REGISTRATION_ERROR',
  'ADMIN_CORRECTION',
  'OTHER',
];

const productUnits = Object.keys(unitLabels) as ProductUnitOfMeasure[];

type InventoryTab =
  | 'products'
  | 'categories'
  | 'suppliers'
  | 'stock-in'
  | 'adjustment'
  | 'history';

type ProductDialogState =
  | { mode: 'create'; barcode?: string }
  | { mode: 'edit'; product: Product };

type CatalogDialogState =
  | { kind: 'category'; mode: 'create' }
  | { category: ProductCategory; kind: 'category'; mode: 'edit' }
  | { kind: 'supplier'; mode: 'create' }
  | { kind: 'supplier'; mode: 'edit'; supplier: Supplier };

export function ProductsInventoryPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const isAdmin = auth.session?.user.role === 'ADMIN';
  const [tab, setTab] = useState<InventoryTab>('products');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [barcodeLookupMessage, setBarcodeLookupMessage] = useState<string | null>(
    null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const productDialog = useDialogPresence<ProductDialogState>();
  const catalogDialog = useDialogPresence<CatalogDialogState>();
  const deactivateDialog = useDialogPresence<Product>();
  const selectedProductId = selectedId;

  const productsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () =>
      listProducts(token!, {
        active:
          activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE',
        categoryId: categoryFilter || undefined,
        search,
        supplierId: supplierFilter || undefined,
      }),
    queryKey: ['products', search, activeFilter, categoryFilter, supplierFilter],
  });

  const categoriesQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listProductCategories(token!),
    queryKey: ['product-categories'],
  });

  const suppliersQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listSuppliers(token!),
    queryKey: ['suppliers'],
  });

  const selectedProductQuery = useQuery({
    enabled: Boolean(token && selectedProductId),
    queryFn: () => getProduct(token!, selectedProductId!),
    queryKey: ['product', selectedProductId],
  });

  const movementsQuery = useQuery({
    enabled: Boolean(token && selectedProductId),
    queryFn: () => listProductMovements(token!, selectedProductId!),
    queryKey: ['inventory-movements', selectedProductId],
  });

  const summaryQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getInventorySummary(token!),
    queryKey: ['inventory-summary'],
  });

  const saveProductMutation = useMutation({
    mutationFn: (input: ProductInput) => {
      const state = productDialog.value;
      if (state?.mode === 'edit') {
        return updateProduct(token!, state.product.id, input);
      }
      return createProduct(token!, input);
    },
    onSuccess: async (product) => {
      productDialog.close();
      setSelectedId(product.id);
      await invalidateInventory(queryClient, product.id);
    },
  });

  const deactivateProductMutation = useMutation({
    mutationFn: (product: Product) => deactivateProduct(token!, product.id),
    onSuccess: async (product) => {
      deactivateDialog.close();
      await invalidateInventory(queryClient, product.id);
    },
  });

  const saveCatalogMutation = useMutation({
    mutationFn: (input: ProductCategoryInput | SupplierInput) => {
      const state = catalogDialog.value;
      if (state?.kind === 'category' && state.mode === 'edit') {
        return updateProductCategory(token!, state.category.id, input);
      }
      if (state?.kind === 'category') {
        return createProductCategory(token!, input as ProductCategoryInput);
      }
      if (state?.kind === 'supplier' && state.mode === 'edit') {
        return updateSupplier(token!, state.supplier.id, input as SupplierInput);
      }
      return createSupplier(token!, input as SupplierInput);
    },
    onSuccess: async () => {
      catalogDialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product-categories'] }),
        queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
    },
  });

  const stockInMutation = useMutation({
    mutationFn: (input: StockInInput) => createStockIn(token!, input),
    onSuccess: async (response) => {
      setSelectedId(response.product.id);
      setTab('history');
      await invalidateInventory(queryClient, response.product.id);
    },
  });

  const adjustmentMutation = useMutation({
    mutationFn: (input: AdjustStockInput) => adjustStock(token!, input),
    onSuccess: async (response) => {
      setSelectedId(response.product.id);
      setTab('history');
      await invalidateInventory(queryClient, response.product.id);
    },
  });

  useRedirectOnUnauthorized(productsQuery.error);
  useRedirectOnUnauthorized(categoriesQuery.error);
  useRedirectOnUnauthorized(suppliersQuery.error);
  useRedirectOnUnauthorized(selectedProductQuery.error);
  useRedirectOnUnauthorized(movementsQuery.error);
  useRedirectOnUnauthorized(summaryQuery.error);
  useRedirectOnUnauthorized(saveProductMutation.error);
  useRedirectOnUnauthorized(saveCatalogMutation.error);
  useRedirectOnUnauthorized(stockInMutation.error);
  useRedirectOnUnauthorized(adjustmentMutation.error);
  useRedirectOnUnauthorized(deactivateProductMutation.error);

  const products = productsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const suppliers = suppliersQuery.data ?? [];
  const selectedProduct = selectedProductQuery.data;
  const activeProducts = products.filter((product) => product.active);
  const isRefreshing =
    productsQuery.isFetching ||
    categoriesQuery.isFetching ||
    suppliersQuery.isFetching ||
    selectedProductQuery.isFetching ||
    movementsQuery.isFetching ||
    summaryQuery.isFetching;

  useEffect(() => {
    if (!selectedId && products.length > 0) {
      setSelectedId(products[0].id);
    }
  }, [products, selectedId]);

  function handleBarcodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = search.trim();
    if (!code) {
      return;
    }

    const product = products.find((candidate) => candidate.barcode === code);
    if (product) {
      setSelectedId(product.id);
      setTab('products');
      setBarcodeLookupMessage(`Producto encontrado: ${product.name}.`);
      return;
    }

    setBarcodeLookupMessage('No existe un producto activo o visible con ese codigo.');
  }

  return (
    <div className="resource-page inventory-page">
      <section className="page-heading">
        <div>
          <p>Gestion</p>
          <h1>Inventario y productos</h1>
        </div>
        <div className="page-heading__actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => setTab('stock-in')}
          >
            <PackagePlus size={17} aria-hidden="true" />
            Ingresar stock
          </button>
          <button
            className="button button--primary"
            type="button"
            disabled={!isAdmin}
            onClick={() => {
              saveProductMutation.reset();
              productDialog.open({ mode: 'create' });
            }}
          >
            <Plus size={17} aria-hidden="true" />
            Crear producto
          </button>
        </div>
      </section>

      {!isAdmin ? (
        <div className="permission-note" role="status">
          <SlidersHorizontal size={17} aria-hidden="true" />
          <span>
            Tu rol puede buscar y revisar productos. Las acciones de catalogo y
            movimientos quedan reservadas para ADMIN.
          </span>
        </div>
      ) : null}

      <InventorySummaryPanel
        isLoading={summaryQuery.isLoading}
        summary={summaryQuery.data}
        onOpenHistory={(productId) => {
          setSelectedId(productId);
          setTab('history');
        }}
        onReviewProduct={(productId) => {
          setSelectedId(productId);
          setTab('products');
        }}
      />

      <section className="resource-panel">
        <div className="resource-toolbar inventory-toolbar">
          <div className="toolbar-summary">
            <strong>{products.length}</strong>
            <span>productos visibles</span>
          </div>

          <form className="inventory-barcode-search" onSubmit={handleBarcodeSubmit}>
            <label className="search-field">
              <span className="sr-only">Buscar producto</span>
              <input
                placeholder="Escanea o escribe el codigo, nombre o marca"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setBarcodeLookupMessage(null);
                }}
              />
            </label>
            <button className="button button--secondary" type="submit">
              <Barcode size={17} aria-hidden="true" />
              Buscar
            </button>
          </form>

          <label className="toolbar-select">
            Estado
            <select
              value={activeFilter}
              onChange={(event) =>
                setActiveFilter(event.target.value as typeof activeFilter)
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
            onClick={() => {
              void productsQuery.refetch();
              void categoriesQuery.refetch();
              void suppliersQuery.refetch();
              void summaryQuery.refetch();
              if (selectedId) {
                void selectedProductQuery.refetch();
                void movementsQuery.refetch();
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

        {barcodeLookupMessage ? (
          <div className="calendar-feedback">
            <div className="inline-state">
              <Search size={17} aria-hidden="true" />
              <span>{barcodeLookupMessage}</span>
              {isAdmin && !products.some((product) => product.barcode === search.trim()) ? (
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => {
                    saveProductMutation.reset();
                    productDialog.open({ mode: 'create', barcode: search.trim() });
                  }}
                >
                  Crear con codigo
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="segmented-control inventory-tabs" role="tablist">
          {[
            ['products', 'Productos'],
            ['categories', 'Categorias'],
            ['suppliers', 'Proveedores'],
            ['stock-in', 'Ingreso'],
            ['adjustment', 'Ajuste'],
            ['history', 'Historial'],
          ].map(([value, label]) => (
            <button
              key={value}
              className={`segmented-control__item ${
                tab === value ? 'segmented-control__item--active' : ''
              }`}
              type="button"
              onClick={() => setTab(value as InventoryTab)}
            >
              {label}
            </button>
          ))}
        </div>

        {productsQuery.isLoading ? (
          <LoadingState label="Cargando productos" />
        ) : productsQuery.isError ? (
          <ErrorState
            error={productsQuery.error}
            fallback="No se pudieron cargar los productos."
          />
        ) : (
          <div className="inventory-workspace">
            {tab === 'products' ? (
              <>
                <ProductList
                  categoryFilter={categoryFilter}
                  categories={categories}
                  products={products}
                  selectedId={selectedId}
                  supplierFilter={supplierFilter}
                  suppliers={suppliers}
                  onCategoryFilterChange={setCategoryFilter}
                  onSelect={setSelectedId}
                  onSupplierFilterChange={setSupplierFilter}
                />
                <ProductDetail
                  isAdmin={isAdmin}
                  product={selectedProduct}
                  isLoading={selectedProductQuery.isLoading}
                  movements={movementsQuery.data ?? []}
                  onAdjust={() => setTab('adjustment')}
                  onDeactivate={() => selectedProduct && deactivateDialog.open(selectedProduct)}
                  onEdit={() => {
                    if (selectedProduct) {
                      saveProductMutation.reset();
                      productDialog.open({ mode: 'edit', product: selectedProduct });
                    }
                  }}
                  onStockIn={() => setTab('stock-in')}
                />
              </>
            ) : null}

            {tab === 'categories' ? (
              <CatalogPanel
                categories={categories}
                isAdmin={isAdmin}
                kind="category"
                onCreate={() => {
                  saveCatalogMutation.reset();
                  catalogDialog.open({ kind: 'category', mode: 'create' });
                }}
                onDeactivate={(category) =>
                  void deactivateProductCategory(token!, category.id).then(() =>
                    queryClient.invalidateQueries({ queryKey: ['product-categories'] }),
                  )
                }
                onEdit={(category) => {
                  saveCatalogMutation.reset();
                  catalogDialog.open({ category, kind: 'category', mode: 'edit' });
                }}
                suppliers={suppliers}
              />
            ) : null}

            {tab === 'suppliers' ? (
              <CatalogPanel
                categories={categories}
                isAdmin={isAdmin}
                kind="supplier"
                onCreate={() => {
                  saveCatalogMutation.reset();
                  catalogDialog.open({ kind: 'supplier', mode: 'create' });
                }}
                onDeactivate={(supplier) =>
                  void deactivateSupplier(token!, supplier.id).then(() =>
                    queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
                  )
                }
                onEdit={(supplier) => {
                  saveCatalogMutation.reset();
                  catalogDialog.open({ kind: 'supplier', mode: 'edit', supplier });
                }}
                suppliers={suppliers}
              />
            ) : null}

            {tab === 'stock-in' ? (
              <MovementPanel
                error={stockInMutation.error}
                isAdmin={isAdmin}
                isSaving={stockInMutation.isPending}
                mode="stock-in"
                products={activeProducts}
                selectedProduct={selectedProduct}
                suppliers={suppliers.filter((supplier) => supplier.active)}
                onSubmit={(input) => stockInMutation.mutate(input as StockInInput)}
              />
            ) : null}

            {tab === 'adjustment' ? (
              <MovementPanel
                error={adjustmentMutation.error}
                isAdmin={isAdmin}
                isSaving={adjustmentMutation.isPending}
                mode="adjustment"
                products={activeProducts}
                selectedProduct={selectedProduct}
                suppliers={suppliers.filter((supplier) => supplier.active)}
                onSubmit={(input) => adjustmentMutation.mutate(input as AdjustStockInput)}
              />
            ) : null}

            {tab === 'history' ? (
              <HistoryPanel
                movements={movementsQuery.data ?? []}
                product={selectedProduct}
                isLoading={movementsQuery.isLoading}
                suppliers={suppliers}
              />
            ) : null}
          </div>
        )}
      </section>

      {productDialog.value ? (
        <ResourceDialog
          title={
            productDialog.value.mode === 'edit'
              ? 'Editar producto'
              : 'Crear producto'
          }
          subtitle="El stock actual no se edita desde este formulario."
          isClosing={productDialog.isClosing}
          onClose={productDialog.close}
        >
          <ProductForm
            categories={categories.filter((category) => category.active)}
            error={saveProductMutation.error}
            initialBarcode={
              productDialog.value.mode === 'create'
                ? productDialog.value.barcode
                : undefined
            }
            initialProduct={
              productDialog.value.mode === 'edit'
                ? productDialog.value.product
                : undefined
            }
            isSaving={saveProductMutation.isPending}
            suppliers={suppliers.filter((supplier) => supplier.active)}
            onCancel={productDialog.close}
            onSubmit={(input) => saveProductMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {catalogDialog.value ? (
        <ResourceDialog
          title={
            catalogDialog.value.kind === 'category'
              ? catalogDialog.value.mode === 'edit'
                ? 'Editar categoria'
                : 'Crear categoria'
              : catalogDialog.value.mode === 'edit'
                ? 'Editar proveedor'
                : 'Crear proveedor'
          }
          isClosing={catalogDialog.isClosing}
          onClose={catalogDialog.close}
        >
          <CatalogForm
            error={saveCatalogMutation.error}
            initialCategory={
              catalogDialog.value.kind === 'category' &&
              catalogDialog.value.mode === 'edit'
                ? catalogDialog.value.category
                : undefined
            }
            initialSupplier={
              catalogDialog.value.kind === 'supplier' &&
              catalogDialog.value.mode === 'edit'
                ? catalogDialog.value.supplier
                : undefined
            }
            isSaving={saveCatalogMutation.isPending}
            kind={catalogDialog.value.kind}
            onCancel={catalogDialog.close}
            onSubmit={(input) => saveCatalogMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}

      {deactivateDialog.value ? (
        <ResourceDialog
          title="Desactivar producto"
          subtitle="Se conserva el historial y los movimientos."
          isClosing={deactivateDialog.isClosing}
          onClose={deactivateDialog.close}
          footer={
            <>
              <button
                className="button button--secondary"
                type="button"
                onClick={deactivateDialog.close}
              >
                Cancelar
              </button>
              <button
                className="button button--danger"
                type="button"
                disabled={deactivateProductMutation.isPending}
                onClick={() =>
                  deactivateProductMutation.mutate(deactivateDialog.value!)
                }
              >
                {deactivateProductMutation.isPending ? (
                  <Loader2 className="spin" size={17} aria-hidden="true" />
                ) : (
                  <Trash2 size={17} aria-hidden="true" />
                )}
                Desactivar
              </button>
            </>
          }
        >
          <p className="modal-copy">
            Vas a desactivar <strong>{deactivateDialog.value.name}</strong>. No
            se eliminan movimientos ni stock historico.
          </p>
          {deactivateProductMutation.error ? (
            <FormAlert
              error={deactivateProductMutation.error}
              fallback="No se pudo desactivar el producto."
            />
          ) : null}
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function InventorySummaryPanel({
  isLoading,
  onOpenHistory,
  onReviewProduct,
  summary,
}: {
  isLoading: boolean;
  onOpenHistory: (productId: string) => void;
  onReviewProduct: (productId: string) => void;
  summary: InventorySummary | undefined;
}) {
  const firstLowStock = summary?.lowStockProducts[0];
  const firstOutOfStock = summary?.outOfStockProducts[0];
  const firstNegativeStock = summary?.negativeStockProducts[0];
  const firstMovement = summary?.recentMovements[0];

  return (
    <section className="inventory-summary" aria-label="Alertas de inventario">
      <InventoryAlertCard
        icon={<AlertTriangle size={18} aria-hidden="true" />}
        isLoading={isLoading}
        label="Productos bajo stock"
        tone={summary && summary.lowStockCount > 0 ? 'warning' : 'ok'}
        value={summary ? String(summary.lowStockCount) : '-'}
        detail={
          firstLowStock
            ? `${firstLowStock.name}: ${formatQuantity(firstLowStock.currentStock)} / min. ${formatQuantity(firstLowStock.minimumStock)}`
            : 'Sin productos bajo minimo.'
        }
        actionLabel={firstLowStock ? 'Revisar inventario' : undefined}
        onAction={
          firstLowStock ? () => onReviewProduct(firstLowStock.id) : undefined
        }
      />
      <InventoryAlertCard
        icon={<Boxes size={18} aria-hidden="true" />}
        isLoading={isLoading}
        label="Productos sin stock"
        tone={summary && summary.outOfStockCount > 0 ? 'danger' : 'ok'}
        value={summary ? String(summary.outOfStockCount) : '-'}
        detail={
          firstOutOfStock
            ? `${firstOutOfStock.name}: stock ${formatQuantity(firstOutOfStock.currentStock)}`
            : 'Sin alertas de stock cero.'
        }
        actionLabel={firstOutOfStock ? 'Revisar inventario' : undefined}
        onAction={
          firstOutOfStock ? () => onReviewProduct(firstOutOfStock.id) : undefined
        }
      />
      <InventoryAlertCard
        icon={<Archive size={18} aria-hidden="true" />}
        isLoading={isLoading}
        label="Stock negativo"
        tone={summary && summary.negativeStockCount > 0 ? 'danger' : 'ok'}
        value={summary ? String(summary.negativeStockCount) : '-'}
        detail={
          firstNegativeStock
            ? `${firstNegativeStock.name}: ${formatQuantity(firstNegativeStock.currentStock)}`
            : 'Sin casos detectados.'
        }
        actionLabel={firstNegativeStock ? 'Revisar inventario' : undefined}
        onAction={
          firstNegativeStock
            ? () => onReviewProduct(firstNegativeStock.id)
            : undefined
        }
      />
      <InventoryAlertCard
        icon={<ClipboardList size={18} aria-hidden="true" />}
        isLoading={isLoading}
        label="Ultimos movimientos"
        tone="neutral"
        value={summary ? String(summary.recentMovements.length) : '-'}
        detail={
          firstMovement
            ? `${firstMovement.product.name}: ${firstMovement.type === 'STOCK_IN' ? 'Ingreso' : 'Ajuste'} ${formatQuantity(firstMovement.quantityDelta)}`
            : 'Sin movimientos registrados.'
        }
        actionLabel={firstMovement ? 'Ver movimientos' : undefined}
        onAction={
          firstMovement ? () => onOpenHistory(firstMovement.productId) : undefined
        }
      />
    </section>
  );
}

function InventoryAlertCard({
  actionLabel,
  detail,
  icon,
  isLoading,
  label,
  onAction,
  tone,
  value,
}: {
  actionLabel?: string;
  detail: string;
  icon: ReactNode;
  isLoading: boolean;
  label: string;
  onAction?: () => void;
  tone: 'danger' | 'neutral' | 'ok' | 'warning';
  value: string;
}) {
  return (
    <article className={`inventory-alert-card inventory-alert-card--${tone}`}>
      <div className="inventory-alert-card__top">
        <span>{icon}</span>
        <strong>{isLoading ? '...' : value}</strong>
      </div>
      <div>
        <h2>{label}</h2>
        <p>{isLoading ? 'Actualizando resumen.' : detail}</p>
      </div>
      {actionLabel && onAction ? (
        <button className="button button--secondary" type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </article>
  );
}

function ProductList({
  categories,
  categoryFilter,
  onCategoryFilterChange,
  onSelect,
  onSupplierFilterChange,
  products,
  selectedId,
  supplierFilter,
  suppliers,
}: {
  categories: ProductCategory[];
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  onSelect: (id: string) => void;
  onSupplierFilterChange: (value: string) => void;
  products: Product[];
  selectedId: string | null;
  supplierFilter: string;
  suppliers: Supplier[];
}) {
  return (
    <div className="inventory-list">
      <div className="inventory-filter-row">
        <label className="toolbar-select">
          Categoria
          <select
            value={categoryFilter}
            onChange={(event) => onCategoryFilterChange(event.target.value)}
          >
            <option value="">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="toolbar-select">
          Proveedor
          <select
            value={supplierFilter}
            onChange={(event) => onSupplierFilterChange(event.target.value)}
          >
            <option value="">Todos</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {products.length === 0 ? (
        <EmptyState title="No hay productos visibles">
          Ajusta la busqueda o crea el primer producto del catalogo.
        </EmptyState>
      ) : (
        products.map((product) => (
          <button
            key={product.id}
            className={`inventory-list-item ${
              selectedId === product.id ? 'inventory-list-item--active' : ''
            }`}
            type="button"
            onClick={() => onSelect(product.id)}
          >
            <span
              className={`status-chip ${
                product.active ? 'status-chip--active' : 'status-chip--inactive'
              }`}
            >
              {product.active ? 'Activo' : 'Inactivo'}
            </span>
            <strong>{product.name}</strong>
            <small>{[product.brand, product.internalCode].filter(Boolean).join(' - ') || 'Sin marca/codigo'}</small>
            <span>
              Stock {formatQuantity(product.currentStock)} {unitLabels[product.unitOfMeasure]}
            </span>
          </button>
        ))
      )}
    </div>
  );
}

function ProductDetail({
  isAdmin,
  isLoading,
  movements,
  onAdjust,
  onDeactivate,
  onEdit,
  onStockIn,
  product,
}: {
  isAdmin: boolean;
  isLoading: boolean;
  movements: InventoryMovement[];
  onAdjust: () => void;
  onDeactivate: () => void;
  onEdit: () => void;
  onStockIn: () => void;
  product: Product | undefined;
}) {
  if (isLoading) {
    return <LoadingState label="Cargando detalle" />;
  }

  if (!product) {
    return (
      <EmptyState title="Selecciona un producto">
        El detalle, stock e historial apareceran aqui.
      </EmptyState>
    );
  }

  return (
    <article className="inventory-detail">
      <header className="inventory-detail__header">
        <div>
          <span
            className={`status-chip ${
              product.active ? 'status-chip--active' : 'status-chip--inactive'
            }`}
          >
            {product.active ? 'Activo' : 'Inactivo'}
          </span>
          <h2>{product.name}</h2>
          <p>{optionalText(product.description)}</p>
        </div>
        <div className="inventory-detail__actions">
          <ActivityTimeline
            entityId={product.id}
            entityLabel="Producto"
            entityType="PRODUCT"
            labels={{
              appointment: 'Cita',
              clinicalRecord: 'Ficha clinica',
              pet: 'Mascota',
              reminder: 'Recordatorio',
              service: 'Servicio',
              tutor: 'Tutor',
            }}
            subject={product.name}
          />
          {isAdmin ? (
            <>
              <button className="button button--secondary" type="button" onClick={onEdit}>
                <Pencil size={17} aria-hidden="true" />
                Editar
              </button>
              <button
                className="icon-button icon-button--danger"
                type="button"
                title="Desactivar producto"
                aria-label="Desactivar producto"
                disabled={!product.active}
                onClick={onDeactivate}
              >
                <Trash2 size={17} aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </header>

      <div className="sensitive-note">
        <Archive size={18} aria-hidden="true" />
        <span>
          El stock actual es solo lectura. Para cambiarlo usa ingreso de stock o
          ajuste por conteo fisico.
        </span>
      </div>

      {!product.active ? (
        <div className="form-alert" role="alert">
          Producto inactivo. No debe usarse para nuevos movimientos operativos.
        </div>
      ) : null}
      {!product.controlsStock ? (
        <div className="form-alert" role="alert">
          Este producto no controla stock. El backend rechazara ingresos o ajustes.
        </div>
      ) : null}

      <div className="quote-meta-grid">
        <InfoTile label="Stock actual" value={formatQuantity(product.currentStock)} />
        <InfoTile label="Stock minimo" value={formatQuantity(product.minimumStock)} />
        <InfoTile label="Unidad" value={unitLabels[product.unitOfMeasure]} />
        <InfoTile label="Precio venta" value={formatMoney(product.salePriceCents)} />
        <InfoTile label="Costo ref." value={product.unitCostCents === null ? 'Oculto/no informado' : formatMoney(product.unitCostCents)} />
        <InfoTile label="Categoria" value={product.category?.name ?? 'Sin categoria'} />
        <InfoTile label="Proveedor" value={product.supplier?.name ?? 'Sin proveedor'} />
        <InfoTile label="Barcode" value={product.barcode ?? 'No informado'} />
      </div>

      <footer className="quote-transition-bar">
        <button
          className="button button--secondary"
          type="button"
          disabled={!isAdmin || !product.active || !product.controlsStock}
          onClick={onStockIn}
        >
          <PackagePlus size={17} aria-hidden="true" />
          Ingresar stock
        </button>
        <button
          className="button button--secondary"
          type="button"
          disabled={!isAdmin || !product.active || !product.controlsStock}
          onClick={onAdjust}
        >
          <ClipboardList size={17} aria-hidden="true" />
          Ajustar stock
        </button>
      </footer>

      <section className="quote-section">
        <div className="quote-section__heading">
          <div>
            <h3>Ultimos movimientos</h3>
            <p>{movements.length} registros para este producto</p>
          </div>
        </div>
        <MovementList movements={movements.slice(0, 5)} suppliers={[]} />
      </section>
    </article>
  );
}

function CatalogPanel({
  categories,
  isAdmin,
  kind,
  onCreate,
  onDeactivate,
  onEdit,
  suppliers,
}: {
  categories: ProductCategory[];
  isAdmin: boolean;
  kind: 'category' | 'supplier';
  onCreate: () => void;
  onDeactivate: (item: ProductCategory & Supplier) => void;
  onEdit: (item: ProductCategory & Supplier) => void;
  suppliers: Supplier[];
}) {
  const items = kind === 'category' ? categories : suppliers;
  return (
    <section className="inventory-full-panel">
      <div className="inventory-section-heading">
        <div>
          <h2>{kind === 'category' ? 'Categorias' : 'Proveedores'}</h2>
          <p>Administracion basica del catalogo.</p>
        </div>
        <button
          className="button button--primary"
          type="button"
          disabled={!isAdmin}
          onClick={onCreate}
        >
          <Plus size={17} aria-hidden="true" />
          Crear
        </button>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              {kind === 'supplier' ? <th>Contacto</th> : null}
              <th>Estado</th>
              <th>Actualizado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                  {'email' in item ? (
                    <small>{optionalText((item as Supplier).email)}</small>
                  ) : null}
                </td>
                {kind === 'supplier' ? (
                  <td>{optionalText((item as Supplier).contactName)}</td>
                ) : null}
                <td>
                  <span
                    className={`status-chip ${
                      item.active ? 'status-chip--active' : 'status-chip--inactive'
                    }`}
                  >
                    {item.active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td>{formatDateTime(item.updatedAt)}</td>
                <td>
                  <div className="row-actions">
                    <button
                      className="icon-button"
                      type="button"
                      title="Editar"
                      aria-label="Editar"
                      disabled={!isAdmin}
                      onClick={() => onEdit(item as ProductCategory & Supplier)}
                    >
                      <Pencil size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="icon-button icon-button--danger"
                      type="button"
                      title="Desactivar"
                      aria-label="Desactivar"
                      disabled={!isAdmin || !item.active}
                      onClick={() => onDeactivate(item as ProductCategory & Supplier)}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MovementPanel({
  error,
  isAdmin,
  isSaving,
  mode,
  onSubmit,
  products,
  selectedProduct,
  suppliers,
}: {
  error: unknown;
  isAdmin: boolean;
  isSaving: boolean;
  mode: 'adjustment' | 'stock-in';
  onSubmit: (input: StockInInput | AdjustStockInput) => void;
  products: Product[];
  selectedProduct: Product | undefined;
  suppliers: Supplier[];
}) {
  const [productId, setProductId] = useState(selectedProduct?.id ?? '');
  const [quantity, setQuantity] = useState('');
  const [physicalStock, setPhysicalStock] = useState('');
  const [reason, setReason] = useState<InventoryMovementReason>(
    mode === 'stock-in' ? 'PURCHASE' : 'PHYSICAL_COUNT',
  );
  const [supplierId, setSupplierId] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const product = products.find((candidate) => candidate.id === productId);

  useEffect(() => {
    setProductId(selectedProduct?.id ?? products[0]?.id ?? '');
  }, [products, selectedProduct]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!isAdmin) {
      setFormError('No tienes permiso para ejecutar movimientos de inventario.');
      return;
    }
    if (!product) {
      setFormError('Selecciona un producto.');
      return;
    }
    if (!product.active) {
      setFormError('Producto inactivo. No se puede mover stock.');
      return;
    }
    if (!product.controlsStock) {
      setFormError('Este producto no controla stock.');
      return;
    }

    const common = {
      documentNumber: toNullableString(documentNumber),
      notes: toNullableString(notes),
      occurredAt: occurredAt ? new Date(occurredAt).toISOString() : undefined,
      productId: product.id,
      reason,
      supplierId: supplierId || undefined,
    };

    if (mode === 'stock-in') {
      const parsedQuantity = Number(quantity);
      if (!isValidPositiveDecimal(parsedQuantity, quantity)) {
        setFormError('Ingresa una cantidad positiva con hasta tres decimales.');
        return;
      }
      onSubmit({ ...common, quantity: parsedQuantity });
      return;
    }

    const parsedPhysicalStock = Number(physicalStock);
    if (!isValidNonNegativeDecimal(parsedPhysicalStock, physicalStock)) {
      setFormError('Ingresa el stock fisico correcto con hasta tres decimales.');
      return;
    }
    if (parsedPhysicalStock === Number(product.currentStock)) {
      setFormError('El stock fisico debe cambiar respecto del stock actual.');
      return;
    }
    onSubmit({ ...common, physicalStock: parsedPhysicalStock });
  }

  return (
    <section className="inventory-movement-panel">
      <div className="inventory-section-heading">
        <div>
          <h2>{mode === 'stock-in' ? 'Ingreso de stock' : 'Ajuste de stock'}</h2>
          <p>
            {mode === 'stock-in'
              ? 'Registra entradas positivas de inventario.'
              : 'Ingresa el stock fisico final; el backend calcula el delta.'}
          </p>
        </div>
      </div>
      <form className="resource-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor={`movement-product-${mode}`}>Producto</label>
          <select
            id={`movement-product-${mode}`}
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
          >
            <option value="">Seleccionar producto</option>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} - {item.barcode ?? item.internalCode ?? 'sin codigo'}
              </option>
            ))}
          </select>
        </div>

        {product ? (
          <div className="quote-meta-grid">
            <InfoTile label="Stock actual" value={formatQuantity(product.currentStock)} />
            <InfoTile label="Stock minimo" value={formatQuantity(product.minimumStock)} />
            <InfoTile label="Unidad" value={unitLabels[product.unitOfMeasure]} />
          </div>
        ) : null}

        <div className="form-grid form-grid--two">
          {mode === 'stock-in' ? (
            <div className="field">
              <label htmlFor="stock-in-quantity">Cantidad</label>
              <input
                id="stock-in-quantity"
                inputMode="decimal"
                min="0.001"
                step="0.001"
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="adjustment-physical-stock">Stock fisico correcto</label>
              <input
                id="adjustment-physical-stock"
                inputMode="decimal"
                min="0"
                step="0.001"
                type="number"
                value={physicalStock}
                onChange={(event) => setPhysicalStock(event.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor={`movement-reason-${mode}`}>Motivo</label>
            <select
              id={`movement-reason-${mode}`}
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as InventoryMovementReason)
              }
            >
              {(mode === 'stock-in' ? stockInReasons : adjustmentReasons).map(
                (item) => (
                  <option key={item} value={item}>
                    {reasonLabels[item]}
                  </option>
                ),
              )}
            </select>
          </div>
        </div>

        <div className="form-grid form-grid--three">
          <div className="field">
            <label htmlFor={`movement-supplier-${mode}`}>Proveedor opcional</label>
            <select
              id={`movement-supplier-${mode}`}
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
            >
              <option value="">Sin proveedor</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`movement-document-${mode}`}>Documento opcional</label>
            <input
              id={`movement-document-${mode}`}
              value={documentNumber}
              onChange={(event) => setDocumentNumber(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor={`movement-date-${mode}`}>Fecha opcional</label>
            <input
              id={`movement-date-${mode}`}
              type="datetime-local"
              value={occurredAt}
              onChange={(event) => setOccurredAt(event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor={`movement-notes-${mode}`}>Observacion opcional</label>
          <textarea
            id={`movement-notes-${mode}`}
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>

        {formError ? (
          <div className="form-alert" role="alert">
            {formError}
          </div>
        ) : null}
        {error ? (
          <FormAlert error={error} fallback="No se pudo guardar el movimiento." />
        ) : null}

        <div className="form-actions">
          <button
            className="button button--primary"
            type="submit"
            disabled={isSaving || !isAdmin}
          >
            {isSaving ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <PackagePlus size={17} aria-hidden="true" />
            )}
            Guardar movimiento
          </button>
        </div>
      </form>
    </section>
  );
}

function HistoryPanel({
  isLoading,
  movements,
  product,
  suppliers,
}: {
  isLoading: boolean;
  movements: InventoryMovement[];
  product: Product | undefined;
  suppliers: Supplier[];
}) {
  return (
    <section className="inventory-full-panel">
      <div className="inventory-section-heading">
        <div>
          <h2>Historial de movimientos</h2>
          <p>{product ? product.name : 'Selecciona un producto para revisar movimientos.'}</p>
        </div>
      </div>
      {isLoading ? (
        <LoadingState label="Cargando movimientos" />
      ) : !product ? (
        <EmptyState title="Selecciona un producto">
          El historial se carga por producto.
        </EmptyState>
      ) : (
        <MovementList movements={movements} suppliers={suppliers} />
      )}
    </section>
  );
}

function MovementList({
  movements,
  suppliers,
}: {
  movements: InventoryMovement[];
  suppliers: Supplier[];
}) {
  const suppliersById = useMemo(
    () => new Map(suppliers.map((supplier) => [supplier.id, supplier])),
    [suppliers],
  );
  if (movements.length === 0) {
    return (
      <div className="work-session-empty-inline">
        <Boxes size={18} aria-hidden="true" />
        <span>No hay movimientos registrados para este producto.</span>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Cantidad</th>
            <th>Stock anterior</th>
            <th>Stock nuevo</th>
            <th>Motivo</th>
            <th>Indicadores</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => (
            <tr key={movement.id}>
              <td>{formatDateTime(movement.occurredAt)}</td>
              <td>{getMovementTypeLabel(movement.type)}</td>
              <td>{formatQuantity(movement.quantityDelta)}</td>
              <td>{formatQuantity(movement.stockBefore)}</td>
              <td>{formatQuantity(movement.stockAfter)}</td>
              <td>{reasonLabels[movement.reason]}</td>
              <td>
                <small>
                  {[
                    movement.supplierId
                      ? `Proveedor: ${suppliersById.get(movement.supplierId)?.name ?? 'registrado'}`
                      : null,
                    movement.documentNumber ? 'Documento registrado' : null,
                    movement.createdById ? 'Usuario registrado' : null,
                  ]
                    .filter(Boolean)
                    .join(' - ') || 'Sin indicadores'}
                </small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductForm({
  categories,
  error,
  initialBarcode,
  initialProduct,
  isSaving,
  onCancel,
  onSubmit,
  suppliers,
}: {
  categories: ProductCategory[];
  error: unknown;
  initialBarcode?: string;
  initialProduct?: Product;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (input: ProductInput) => void;
  suppliers: Supplier[];
}) {
  const [form, setForm] = useState(() => ({
    active: initialProduct?.active ?? true,
    barcode: initialProduct?.barcode ?? initialBarcode ?? '',
    brand: initialProduct?.brand ?? '',
    categoryId: initialProduct?.categoryId ?? '',
    controlsStock: initialProduct?.controlsStock ?? true,
    description: initialProduct?.description ?? '',
    internalCode: initialProduct?.internalCode ?? '',
    minimumStock: formatQuantity(initialProduct?.minimumStock ?? '0'),
    name: initialProduct?.name ?? '',
    salePrice: initialProduct ? String(initialProduct.salePriceCents / 100) : '',
    supplierId: initialProduct?.supplierId ?? '',
    unitCost: initialProduct?.unitCostCents ? String(initialProduct.unitCostCents / 100) : '',
    unitOfMeasure: initialProduct?.unitOfMeasure ?? 'UNIT',
  }));
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(true);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const salePrice = Number(form.salePrice);
    const unitCost = form.unitCost === '' ? null : Number(form.unitCost);
    const minimumStock = Number(form.minimumStock);
    if (!form.name.trim()) {
      setFormError('Ingresa el nombre del producto.');
      return;
    }
    if (!Number.isFinite(salePrice) || salePrice < 0) {
      setFormError('Ingresa un precio de venta valido.');
      return;
    }
    if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) {
      setFormError('Ingresa un costo valido o dejalo vacio.');
      return;
    }
    if (!isValidNonNegativeDecimal(minimumStock, form.minimumStock)) {
      setFormError('El stock minimo debe ser cero o mayor, con hasta tres decimales.');
      return;
    }
    onSubmit({
      active: form.active,
      barcode: toNullableString(form.barcode),
      brand: toNullableString(form.brand),
      categoryId: form.categoryId || undefined,
      controlsStock: form.controlsStock,
      description: toNullableString(form.description),
      internalCode: toNullableString(form.internalCode),
      minimumStock,
      name: form.name.trim(),
      salePriceCents: Math.round(salePrice * 100),
      supplierId: form.supplierId || undefined,
      unitCostCents: unitCost === null ? null : Math.round(unitCost * 100),
      unitOfMeasure: form.unitOfMeasure,
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <div className="sensitive-note">
        <Archive size={18} aria-hidden="true" />
        <span>Stock actual: {formatQuantity(initialProduct?.currentStock ?? '0')} (solo lectura).</span>
      </div>
      <div className="form-grid form-grid--two">
        <TextField label="Nombre" value={form.name} onChange={(name) => setForm({ ...form, name })} />
        <TextField label="Marca" value={form.brand} onChange={(brand) => setForm({ ...form, brand })} />
      </div>
      <div className="form-grid form-grid--two">
        <TextField label="Codigo interno" value={form.internalCode} onChange={(internalCode) => setForm({ ...form, internalCode })} />
        <TextField label="Barcode" value={form.barcode} placeholder="Escanea o escribe el codigo" onChange={(barcode) => setForm({ ...form, barcode })} />
      </div>
      <div className="form-grid form-grid--three">
        <TextField label="Precio venta" type="number" value={form.salePrice} onChange={(salePrice) => setForm({ ...form, salePrice })} />
        <TextField label="Costo ref." type="number" value={form.unitCost} onChange={(unitCost) => setForm({ ...form, unitCost })} />
        <TextField label="Stock minimo" type="number" value={form.minimumStock} onChange={(minimumStock) => setForm({ ...form, minimumStock })} />
      </div>
      <div className="form-grid form-grid--three">
        <div className="field">
          <label htmlFor="product-category">Categoria</label>
          <select id="product-category" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
            <option value="">Sin categoria</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="product-supplier">Proveedor</label>
          <select id="product-supplier" value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
            <option value="">Sin proveedor</option>
            {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="product-unit">Unidad</label>
          <select id="product-unit" value={form.unitOfMeasure} onChange={(event) => setForm({ ...form, unitOfMeasure: event.target.value as ProductUnitOfMeasure })}>
            {productUnits.map((unit) => <option key={unit} value={unit}>{unitLabels[unit]}</option>)}
          </select>
        </div>
      </div>
      <div className="form-grid form-grid--two">
        <label className="toggle-field toggle-field--inline">
          <input type="checkbox" checked={form.controlsStock} onChange={(event) => setForm({ ...form, controlsStock: event.target.checked })} />
          <span aria-hidden="true" />
          <strong>Controla stock</strong>
        </label>
        <label className="toggle-field toggle-field--inline">
          <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
          <span aria-hidden="true" />
          <strong>Producto activo</strong>
        </label>
      </div>
      <div className="field">
        <label htmlFor="product-description">Descripcion</label>
        <textarea id="product-description" rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </div>
      {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
      {error ? <FormAlert error={error} fallback="No se pudo guardar el producto." /> : null}
      <div className="form-actions">
        <button className="button button--secondary" type="button" onClick={() => confirmDiscard() && onCancel()}>Cancelar</button>
        <button className="button button--primary" type="submit" disabled={isSaving}>{isSaving ? <Loader2 className="spin" size={17} aria-hidden="true" /> : null}Guardar</button>
      </div>
    </form>
  );
}

function CatalogForm({
  error,
  initialCategory,
  initialSupplier,
  isSaving,
  kind,
  onCancel,
  onSubmit,
}: {
  error: unknown;
  initialCategory?: ProductCategory;
  initialSupplier?: Supplier;
  isSaving: boolean;
  kind: 'category' | 'supplier';
  onCancel: () => void;
  onSubmit: (input: ProductCategoryInput | SupplierInput) => void;
}) {
  const [name, setName] = useState(initialCategory?.name ?? initialSupplier?.name ?? '');
  const [active, setActive] = useState(initialCategory?.active ?? initialSupplier?.active ?? true);
  const [contactName, setContactName] = useState(initialSupplier?.contactName ?? '');
  const [phone, setPhone] = useState(initialSupplier?.phone ?? '');
  const [email, setEmail] = useState(initialSupplier?.email ?? '');
  const [notes, setNotes] = useState(initialSupplier?.notes ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const { confirmDiscard } = useUnsavedChanges(true);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError('Ingresa el nombre.');
      return;
    }
    if (kind === 'category') {
      onSubmit({ active, name: name.trim() });
      return;
    }
    onSubmit({
      active,
      contactName: toNullableString(contactName),
      email: toNullableString(email),
      name: name.trim(),
      notes: toNullableString(notes),
      phone: toNullableString(phone),
    });
  }

  return (
    <form className="resource-form" onSubmit={submit}>
      <TextField label="Nombre" value={name} onChange={setName} />
      {kind === 'supplier' ? (
        <>
          <div className="form-grid form-grid--three">
            <TextField label="Contacto" value={contactName} onChange={setContactName} />
            <TextField label="Telefono" value={phone} onChange={setPhone} />
            <TextField label="Email" value={email} onChange={setEmail} />
          </div>
          <div className="field">
            <label htmlFor="supplier-notes">Notas</label>
            <textarea id="supplier-notes" rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
        </>
      ) : null}
      <label className="toggle-field toggle-field--inline">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        <span aria-hidden="true" />
        <strong>Activo</strong>
      </label>
      {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
      {error ? <FormAlert error={error} fallback="No se pudo guardar el catalogo." /> : null}
      <div className="form-actions">
        <button className="button button--secondary" type="button" onClick={() => confirmDiscard() && onCancel()}>Cancelar</button>
        <button className="button button--primary" type="submit" disabled={isSaving}>{isSaving ? <Loader2 className="spin" size={17} aria-hidden="true" /> : null}Guardar</button>
      </div>
    </form>
  );
}

function TextField({
  label,
  onChange,
  placeholder,
  type = 'text',
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  value: string;
}) {
  const id = `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={type === 'number' ? 'decimal' : undefined}
        min={type === 'number' ? '0' : undefined}
        placeholder={placeholder}
        step={type === 'number' ? '0.001' : undefined}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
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

function formatQuantity(value: string) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? String(numberValue) : value;
}

function formatMoney(cents: number) {
  return new Intl.NumberFormat('es-CL', {
    currency: 'CLP',
    style: 'currency',
  }).format(cents / 100);
}

function getMovementTypeLabel(type: InventoryMovement['type']) {
  if (type === 'STOCK_IN') {
    return 'Ingreso';
  }

  if (type === 'WORK_SESSION_USE') {
    return 'Uso en atencion';
  }

  if (type === 'WORK_SESSION_USE_VOID') {
    return 'Reversa atencion';
  }

  if (type === 'SALE_OUT') {
    return 'Venta';
  }

  if (type === 'SALE_VOID') {
    return 'Anulacion venta';
  }

  if (type === 'RETURN_IN') {
    return 'Devolucion';
  }

  return 'Ajuste';
}

function isValidPositiveDecimal(numberValue: number, rawValue: string) {
  return isValidNonNegativeDecimal(numberValue, rawValue) && numberValue > 0;
}

function isValidNonNegativeDecimal(numberValue: number, rawValue: string) {
  return (
    rawValue.trim() !== '' &&
    Number.isFinite(numberValue) &&
    numberValue >= 0 &&
    /^\d+(?:\.\d{1,3})?$/.test(rawValue.trim())
  );
}

async function invalidateInventory(
  queryClient: ReturnType<typeof useQueryClient>,
  productId: string | null,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['products'] }),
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
