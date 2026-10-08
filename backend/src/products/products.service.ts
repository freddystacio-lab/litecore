import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityLogEntityType, Prisma, UserRole } from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { ListCatalogQueryDto } from './dto/list-catalog-query.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

const productCategorySelect = {
  id: true,
  name: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductCategorySelect;

const supplierSelect = {
  id: true,
  name: true,
  contactName: true,
  phone: true,
  email: true,
  notes: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.SupplierSelect;

const productSelect = {
  id: true,
  internalCode: true,
  barcode: true,
  name: true,
  brand: true,
  categoryId: true,
  supplierId: true,
  description: true,
  salePriceCents: true,
  unitCostCents: true,
  controlsStock: true,
  currentStock: true,
  minimumStock: true,
  unitOfMeasure: true,
  active: true,
  category: {
    select: productCategorySelect,
  },
  supplier: {
    select: supplierSelect,
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductSelect;

type ProductRecord = Prisma.ProductGetPayload<{
  select: typeof productSelect;
}>;

type ProductCategoryRecord = Prisma.ProductCategoryGetPayload<{
  select: typeof productCategorySelect;
}>;

type SupplierRecord = Prisma.SupplierGetPayload<{
  select: typeof supplierSelect;
}>;

export type CatalogOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async findAll(
    query: ListProductsQueryDto = {},
    context?: CatalogOperationContext,
  ) {
    const products = await this.prisma.product.findMany({
      where: this.buildProductWhere(query),
      select: productSelect,
      orderBy: [
        { active: 'desc' },
        { name: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    return products.map((product) => this.toProductResponse(product, context));
  }

  async findOne(id: string, context?: CatalogOperationContext) {
    const product = await this.findProductOrThrow(id);
    return this.toProductResponse(product, context);
  }

  async create(input: CreateProductDto, context?: CatalogOperationContext) {
    await this.validateProductRelations(input.categoryId, input.supplierId);
    await this.ensureActiveCodesAvailable({
      barcode: input.barcode ?? null,
      internalCode: input.internalCode ?? null,
      active: input.active ?? true,
    });

    const product = await this.prisma.product.create({
      data: {
        internalCode: input.internalCode ?? null,
        barcode: input.barcode ?? null,
        name: input.name,
        brand: input.brand ?? null,
        categoryId: input.categoryId ?? null,
        supplierId: input.supplierId ?? null,
        description: input.description ?? null,
        salePriceCents: input.salePriceCents,
        unitCostCents: input.unitCostCents ?? null,
        controlsStock: input.controlsStock ?? true,
        minimumStock: input.minimumStock?.toString() ?? '0',
        unitOfMeasure: input.unitOfMeasure,
        active: input.active ?? true,
      },
      select: productSelect,
    });

    await this.recordProductMutation(
      'product.created',
      'Product created.',
      `Se creo el producto ${product.name}.`,
      product,
      context,
      {
        active: product.active,
        controlsStock: product.controlsStock,
        hasBarcode: Boolean(product.barcode),
        hasInternalCode: Boolean(product.internalCode),
        hasCategory: Boolean(product.categoryId),
        hasSupplier: Boolean(product.supplierId),
      },
    );

    return this.toProductResponse(product, context);
  }

  async update(
    id: string,
    input: UpdateProductDto,
    context?: CatalogOperationContext,
  ) {
    const current = await this.findProductOrThrow(id);
    const data = this.buildProductUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'PRODUCT_UPDATE_EMPTY',
        message: 'Provide at least one product catalog field to update.',
      });
    }

    await this.validateProductRelations(input.categoryId, input.supplierId);
    await this.ensureActiveCodesAvailable({
      barcode: input.barcode !== undefined ? input.barcode : current.barcode,
      internalCode:
        input.internalCode !== undefined
          ? input.internalCode
          : current.internalCode,
      active: input.active !== undefined ? input.active : current.active,
      ignoredProductId: current.id,
    });

    const product = await this.prisma.product.update({
      where: { id },
      data,
      select: productSelect,
    });

    await this.recordProductMutation(
      product.active ? 'product.updated' : 'product.deactivated',
      product.active ? 'Product updated.' : 'Product deactivated.',
      product.active
        ? `Se actualizo el producto ${product.name}.`
        : `Se desactivo el producto ${product.name}.`,
      product,
      context,
      {
        changedFields,
        active: product.active,
        controlsStock: product.controlsStock,
      },
    );

    return this.toProductResponse(product, context);
  }

  async remove(id: string, context?: CatalogOperationContext) {
    const current = await this.findProductOrThrow(id);
    const product = current.active
      ? await this.prisma.product.update({
          where: { id },
          data: { active: false },
          select: productSelect,
        })
      : current;

    await this.recordProductMutation(
      'product.deactivated',
      'Product deactivated.',
      `Se desactivo el producto ${product.name}.`,
      product,
      context,
      {
        deleteMode: 'logical',
        hadMovements: await this.productHasMovements(product.id),
      },
    );

    return this.toProductResponse(product, context);
  }

  findCategories(query: ListCatalogQueryDto = {}) {
    return this.prisma.productCategory.findMany({
      where: this.buildCategoryWhere(query),
      select: productCategorySelect,
      orderBy: [{ active: 'desc' }, { name: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createCategory(
    input: CreateProductCategoryDto,
    context?: CatalogOperationContext,
  ) {
    await this.ensureCategoryNameAvailable(input.name);
    const category = await this.prisma.productCategory.create({
      data: {
        name: input.name,
        active: input.active ?? true,
      },
      select: productCategorySelect,
    });
    await this.recordCatalogAudit(
      'product_category.created',
      'Product category created.',
      'ProductCategory',
      category.id,
      context,
      { active: category.active },
    );
    return category;
  }

  async updateCategory(
    id: string,
    input: UpdateProductCategoryDto,
    context?: CatalogOperationContext,
  ) {
    await this.ensureCategoryExists(id);
    const data: Prisma.ProductCategoryUpdateInput = {};
    if (input.name !== undefined) {
      data.name = input.name;
    }
    if (input.active !== undefined) {
      data.active = input.active;
    }
    const changedFields = Object.keys(data);
    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'PRODUCT_CATEGORY_UPDATE_EMPTY',
        message: 'Provide at least one category field to update.',
      });
    }
    if (input.name !== undefined) {
      await this.ensureCategoryNameAvailable(input.name, id);
    }
    const category = await this.prisma.productCategory.update({
      where: { id },
      data,
      select: productCategorySelect,
    });
    await this.recordCatalogAudit(
      category.active
        ? 'product_category.updated'
        : 'product_category.deactivated',
      category.active
        ? 'Product category updated.'
        : 'Product category deactivated.',
      'ProductCategory',
      category.id,
      context,
      { changedFields, active: category.active },
    );
    return category;
  }

  async removeCategory(id: string, context?: CatalogOperationContext) {
    await this.ensureCategoryExists(id);
    const category = await this.prisma.productCategory.update({
      where: { id },
      data: { active: false },
      select: productCategorySelect,
    });
    await this.recordCatalogAudit(
      'product_category.deactivated',
      'Product category deactivated.',
      'ProductCategory',
      category.id,
      context,
      { deleteMode: 'logical' },
    );
    return category;
  }

  findSuppliers(query: ListCatalogQueryDto = {}) {
    return this.prisma.supplier.findMany({
      where: this.buildSupplierWhere(query),
      select: supplierSelect,
      orderBy: [{ active: 'desc' }, { name: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createSupplier(
    input: CreateSupplierDto,
    context?: CatalogOperationContext,
  ) {
    const supplier = await this.prisma.supplier.create({
      data: {
        name: input.name,
        contactName: input.contactName ?? null,
        phone: input.phone ?? null,
        email: input.email ?? null,
        notes: input.notes ?? null,
        active: input.active ?? true,
      },
      select: supplierSelect,
    });
    await this.recordCatalogAudit(
      'supplier.created',
      'Supplier created.',
      'Supplier',
      supplier.id,
      context,
      {
        active: supplier.active,
        hasContactName: Boolean(supplier.contactName),
        hasPhone: Boolean(supplier.phone),
        hasEmail: Boolean(supplier.email),
        hasNotes: Boolean(supplier.notes),
      },
    );
    return supplier;
  }

  async updateSupplier(
    id: string,
    input: UpdateSupplierDto,
    context?: CatalogOperationContext,
  ) {
    await this.ensureSupplierExists(id);
    const data = this.buildSupplierUpdateData(input);
    const changedFields = Object.keys(data);
    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'SUPPLIER_UPDATE_EMPTY',
        message: 'Provide at least one supplier field to update.',
      });
    }
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data,
      select: supplierSelect,
    });
    await this.recordCatalogAudit(
      supplier.active ? 'supplier.updated' : 'supplier.deactivated',
      supplier.active ? 'Supplier updated.' : 'Supplier deactivated.',
      'Supplier',
      supplier.id,
      context,
      { changedFields, active: supplier.active },
    );
    return supplier;
  }

  async removeSupplier(id: string, context?: CatalogOperationContext) {
    await this.ensureSupplierExists(id);
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: { active: false },
      select: supplierSelect,
    });
    await this.recordCatalogAudit(
      'supplier.deactivated',
      'Supplier deactivated.',
      'Supplier',
      supplier.id,
      context,
      { deleteMode: 'logical' },
    );
    return supplier;
  }

  toProductResponse(
    product: ProductRecord,
    context?: CatalogOperationContext,
  ) {
    return {
      ...product,
      currentStock: product.currentStock.toFixed(3),
      minimumStock: product.minimumStock.toFixed(3),
      unitCostCents:
        context?.actorRole === UserRole.STAFF ? null : product.unitCostCents,
    };
  }

  private buildProductWhere(query: ListProductsQueryDto): Prisma.ProductWhereInput {
    const where: Prisma.ProductWhereInput = {};
    if (query.active !== undefined) {
      where.active = query.active;
    }
    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.supplierId) {
      where.supplierId = query.supplierId;
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { brand: { contains: query.search, mode: 'insensitive' } },
        { internalCode: { contains: query.search, mode: 'insensitive' } },
        { barcode: { contains: query.search } },
      ];
    }
    return where;
  }

  private buildCategoryWhere(query: ListCatalogQueryDto) {
    return {
      ...(query.active !== undefined ? { active: query.active } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: Prisma.QueryMode.insensitive } }
        : {}),
    };
  }

  private buildSupplierWhere(query: ListCatalogQueryDto) {
    return {
      ...(query.active !== undefined ? { active: query.active } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: Prisma.QueryMode.insensitive } }
        : {}),
    };
  }

  private async findProductOrThrow(id: string): Promise<ProductRecord> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: productSelect,
    });
    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found.',
      });
    }
    return product;
  }

  private async validateProductRelations(
    categoryId?: string,
    supplierId?: string,
  ): Promise<void> {
    if (categoryId) {
      const category = await this.prisma.productCategory.findFirst({
        where: { id: categoryId, active: true },
        select: { id: true },
      });
      if (!category) {
        throw new NotFoundException({
          code: 'PRODUCT_CATEGORY_NOT_FOUND',
          message: 'Active product category not found.',
        });
      }
    }
    if (supplierId) {
      const supplier = await this.prisma.supplier.findFirst({
        where: { id: supplierId, active: true },
        select: { id: true },
      });
      if (!supplier) {
        throw new NotFoundException({
          code: 'SUPPLIER_NOT_FOUND',
          message: 'Active supplier not found.',
        });
      }
    }
  }

  private async ensureActiveCodesAvailable(input: {
    barcode: string | null;
    internalCode: string | null;
    active: boolean;
    ignoredProductId?: string;
  }) {
    if (!input.active) {
      return;
    }

    if (input.barcode) {
      const product = await this.prisma.product.findFirst({
        where: {
          barcode: input.barcode,
          active: true,
          id: input.ignoredProductId ? { not: input.ignoredProductId } : undefined,
        },
        select: { id: true },
      });
      if (product) {
        throw new ConflictException({
          code: 'PRODUCT_BARCODE_ALREADY_EXISTS',
          message: 'Another active product already uses this barcode.',
        });
      }
    }

    if (input.internalCode) {
      const product = await this.prisma.product.findFirst({
        where: {
          internalCode: input.internalCode,
          active: true,
          id: input.ignoredProductId ? { not: input.ignoredProductId } : undefined,
        },
        select: { id: true },
      });
      if (product) {
        throw new ConflictException({
          code: 'PRODUCT_INTERNAL_CODE_ALREADY_EXISTS',
          message: 'Another active product already uses this internal code.',
        });
      }
    }
  }

  private async ensureCategoryNameAvailable(
    name: string,
    ignoredCategoryId?: string,
  ) {
    const category = await this.prisma.productCategory.findFirst({
      where: {
        name,
        active: true,
        id: ignoredCategoryId ? { not: ignoredCategoryId } : undefined,
      },
      select: { id: true },
    });
    if (category) {
      throw new ConflictException({
        code: 'PRODUCT_CATEGORY_NAME_ALREADY_EXISTS',
        message: 'Another active product category already uses this name.',
      });
    }
  }

  private async ensureCategoryExists(id: string) {
    const category = await this.prisma.productCategory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundException({
        code: 'PRODUCT_CATEGORY_NOT_FOUND',
        message: 'Product category not found.',
      });
    }
  }

  private async ensureSupplierExists(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!supplier) {
      throw new NotFoundException({
        code: 'SUPPLIER_NOT_FOUND',
        message: 'Supplier not found.',
      });
    }
  }

  private buildProductUpdateData(
    input: UpdateProductDto,
  ): Prisma.ProductUncheckedUpdateInput {
    const data: Prisma.ProductUncheckedUpdateInput = {};

    if (input.internalCode !== undefined) {
      data.internalCode = input.internalCode;
    }
    if (input.barcode !== undefined) {
      data.barcode = input.barcode;
    }
    if (input.name !== undefined) {
      data.name = input.name;
    }
    if (input.brand !== undefined) {
      data.brand = input.brand;
    }
    if (input.categoryId !== undefined) {
      data.categoryId = input.categoryId;
    }
    if (input.supplierId !== undefined) {
      data.supplierId = input.supplierId;
    }
    if (input.description !== undefined) {
      data.description = input.description;
    }
    if (input.salePriceCents !== undefined) {
      data.salePriceCents = input.salePriceCents;
    }
    if (input.unitCostCents !== undefined) {
      data.unitCostCents = input.unitCostCents;
    }
    if (input.controlsStock !== undefined) {
      data.controlsStock = input.controlsStock;
    }
    if (input.minimumStock !== undefined) {
      data.minimumStock = input.minimumStock?.toString() ?? '0';
    }
    if (input.unitOfMeasure !== undefined) {
      data.unitOfMeasure = input.unitOfMeasure;
    }
    if (input.active !== undefined) {
      data.active = input.active;
    }

    return data;
  }

  private buildSupplierUpdateData(input: UpdateSupplierDto): Prisma.SupplierUpdateInput {
    const data: Prisma.SupplierUpdateInput = {};
    if (input.name !== undefined) {
      data.name = input.name;
    }
    if (input.contactName !== undefined) {
      data.contactName = input.contactName;
    }
    if (input.phone !== undefined) {
      data.phone = input.phone;
    }
    if (input.email !== undefined) {
      data.email = input.email;
    }
    if (input.notes !== undefined) {
      data.notes = input.notes;
    }
    if (input.active !== undefined) {
      data.active = input.active;
    }
    return data;
  }

  private async productHasMovements(productId: string): Promise<boolean> {
    const movement = await this.prisma.inventoryMovement.findFirst({
      where: { productId },
      select: { id: true },
    });
    return Boolean(movement);
  }

  private async recordProductMutation(
    action: 'product.created' | 'product.updated' | 'product.deactivated',
    message: string,
    title: string,
    product: ProductRecord,
    context: CatalogOperationContext | undefined,
    metadata: Record<string, unknown>,
  ) {
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: context?.actorUserId,
      entityType: 'Product',
      entityId: product.id,
      layer: 'service',
      module: 'products',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PRODUCT,
      entityId: product.id,
      actorUserId: context?.actorUserId,
      action,
      title,
      metadata,
    });
  }

  private async recordCatalogAudit(
    action: string,
    message: string,
    entityType: 'ProductCategory' | 'Supplier',
    entityId: string,
    context: CatalogOperationContext | undefined,
    metadata: Record<string, unknown>,
  ) {
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: context?.actorUserId,
      entityType,
      entityId,
      layer: 'service',
      module: 'products',
      context,
      metadata,
    });
  }
}

export { productSelect, type ProductRecord };
