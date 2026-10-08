import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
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
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateStockInDto } from './dto/create-stock-in.dto';
import {
  InventoryMovementResponseDto,
  InventoryOperationResponseDto,
  InventorySummaryResponseDto,
} from './dto/inventory-response.dto';
import { ProductMovementsParamDto } from './dto/product-movements-param.dto';
import {
  InventoryOperationContext,
  InventoryService,
} from './inventory.service';

@ApiTags('inventory')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'Get inventory alerts and recent movement summary',
    description:
      'Read-only summary for active products that control stock. STAFF can read it, but cost fields remain hidden.',
  })
  @ApiOkResponse({ type: InventorySummaryResponseDto })
  getSummary(@Req() request: RequestWithContext) {
    return this.inventoryService.getSummary(this.toContext(request));
  }

  @Get('products/:productId/movements')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'List inventory movements for a product',
    description: 'STAFF can read movement history but cost fields are hidden.',
  })
  @ApiParam({ name: 'productId', description: 'Product id.' })
  @ApiOkResponse({ isArray: true, type: InventoryMovementResponseDto })
  @ApiNotFoundResponse({ description: 'Product not found.' })
  listProductMovements(
    @Param() params: ProductMovementsParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.inventoryService.listProductMovements(
      params.productId,
      this.toContext(request),
    );
  }

  @Post('stock-in')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Register stock in',
    description:
      'Creates a STOCK_IN movement and updates Product.currentStock in the same transaction.',
  })
  @ApiCreatedResponse({ type: InventoryOperationResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid stock-in payload.' })
  @ApiConflictResponse({
    description: 'Product inactive, no stock control or negative stock rule violation.',
  })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  createStockIn(
    @Body() input: CreateStockInDto,
    @Req() request: RequestWithContext,
  ) {
    return this.inventoryService.createStockIn(input, this.toContext(request));
  }

  @Post('adjustments')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Adjust stock by physical final stock',
    description:
      'Receives the physical stock counted by the user; backend calculates the signed quantityDelta.',
  })
  @ApiCreatedResponse({ type: InventoryOperationResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid adjustment payload.' })
  @ApiConflictResponse({ description: 'No stock change or movement not allowed.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  adjustStock(
    @Body() input: AdjustStockDto,
    @Req() request: RequestWithContext,
  ) {
    return this.inventoryService.adjustStock(input, this.toContext(request));
  }

  private toContext(request: RequestWithContext): InventoryOperationContext {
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
