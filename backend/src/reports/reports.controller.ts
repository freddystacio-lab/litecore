import { Controller, Get, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { ReportsOperationContext, ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description:
    'Only ADMIN and STAFF can access the operational dashboard MVP. STAFF receives a scoped response.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Get daily operational dashboard summary',
    description:
      'Read-only MVP dashboard. Uses UTC day ranges with inclusive start and exclusive end. STAFF receives scoped operational data and sensitive cash differences are hidden.',
  })
  @ApiOkResponse({ type: DashboardResponseDto })
  dashboard(
    @Query() query: DashboardQueryDto,
    @Req() request: RequestWithContext,
  ) {
    return this.reportsService.dashboard(
      query,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): ReportsOperationContext {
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
