import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { ListCatalogQueryDto } from './dto/list-catalog-query.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { ProductCategoryIdParamDto } from './dto/product-category-id-param.dto';
import { ProductIdParamDto } from './dto/product-id-param.dto';
import {
  ProductCategoryResponseDto,
  ProductResponseDto,
  SupplierResponseDto,
} from './dto/product-response.dto';
import { SupplierIdParamDto } from './dto/supplier-id-param.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import {
  CatalogOperationContext,
  ProductsService,
} from './products.service';

@ApiTags('products')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'List and search products',
    description:
      'Searches active/inactive products by name, brand, internal code or barcode. STAFF can read but cost fields are hidden.',
  })
  @ApiOkResponse({ isArray: true, type: ProductResponseDto })
  findAll(
    @Query() query: ListProductsQueryDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.findAll(query, this.toContext(request));
  }

  @Get('categories')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'List product categories' })
  @ApiOkResponse({ isArray: true, type: ProductCategoryResponseDto })
  findCategories(@Query() query: ListCatalogQueryDto) {
    return this.productsService.findCategories(query);
  }

  @Post('categories')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create product category' })
  @ApiCreatedResponse({ type: ProductCategoryResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid category payload.' })
  @ApiConflictResponse({ description: 'Active category name already exists.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  createCategory(
    @Body() input: CreateProductCategoryDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.createCategory(input, this.toContext(request));
  }

  @Patch('categories/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update product category' })
  @ApiParam({ name: 'id', description: 'Product category id.' })
  @ApiOkResponse({ type: ProductCategoryResponseDto })
  @ApiNotFoundResponse({ description: 'Category not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  updateCategory(
    @Param() params: ProductCategoryIdParamDto,
    @Body() input: UpdateProductCategoryDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.updateCategory(
      params.id,
      input,
      this.toContext(request),
    );
  }

  @Delete('categories/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate product category',
    description: 'Uses logical deactivation to preserve product history.',
  })
  @ApiOkResponse({ type: ProductCategoryResponseDto })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  removeCategory(
    @Param() params: ProductCategoryIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.removeCategory(params.id, this.toContext(request));
  }

  @Get('suppliers')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'List suppliers' })
  @ApiOkResponse({ isArray: true, type: SupplierResponseDto })
  findSuppliers(@Query() query: ListCatalogQueryDto) {
    return this.productsService.findSuppliers(query);
  }

  @Post('suppliers')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create supplier' })
  @ApiCreatedResponse({ type: SupplierResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid supplier payload.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  createSupplier(
    @Body() input: CreateSupplierDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.createSupplier(input, this.toContext(request));
  }

  @Patch('suppliers/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update supplier' })
  @ApiParam({ name: 'id', description: 'Supplier id.' })
  @ApiOkResponse({ type: SupplierResponseDto })
  @ApiNotFoundResponse({ description: 'Supplier not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  updateSupplier(
    @Param() params: SupplierIdParamDto,
    @Body() input: UpdateSupplierDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.updateSupplier(
      params.id,
      input,
      this.toContext(request),
    );
  }

  @Delete('suppliers/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate supplier',
    description: 'Uses logical deactivation to preserve inventory history.',
  })
  @ApiOkResponse({ type: SupplierResponseDto })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  removeSupplier(
    @Param() params: SupplierIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.removeSupplier(params.id, this.toContext(request));
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Get one product' })
  @ApiParam({ name: 'id', description: 'Product id.' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found.' })
  findOne(
    @Param() params: ProductIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.findOne(params.id, this.toContext(request));
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create product',
    description:
      'Creates catalog data only. Initial stock must be registered through inventory stock-in.',
  })
  @ApiCreatedResponse({ type: ProductResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid product payload.' })
  @ApiConflictResponse({ description: 'Barcode or internal code already exists on an active product.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  create(@Body() input: CreateProductDto, @Req() request: RequestWithContext) {
    return this.productsService.create(input, this.toContext(request));
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update product catalog data',
    description:
      'Does not accept currentStock. Stock changes must go through inventory movements.',
  })
  @ApiParam({ name: 'id', description: 'Product id.' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiBadRequestResponse({
    description:
      'Invalid payload, empty update or forbidden currentStock field.',
  })
  @ApiConflictResponse({ description: 'Barcode or internal code already exists on an active product.' })
  @ApiNotFoundResponse({ description: 'Product not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  update(
    @Param() params: ProductIdParamDto,
    @Body() input: UpdateProductDto,
    @Req() request: RequestWithContext,
  ) {
    return this.productsService.update(
      params.id,
      input,
      this.toContext(request),
    );
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate product',
    description:
      'Products are deactivated instead of physically deleted, especially when movements exist.',
  })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  remove(@Param() params: ProductIdParamDto, @Req() request: RequestWithContext) {
    return this.productsService.remove(params.id, this.toContext(request));
  }

  private toContext(request: RequestWithContext): CatalogOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
      actorRole: request.user?.role,
    };
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
