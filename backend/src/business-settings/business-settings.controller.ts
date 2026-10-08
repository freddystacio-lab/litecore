import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import {
  ApiBadRequestResponse,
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
import { SystemEventContext } from '../system-events/system-events.types';
import { BusinessSettingsService } from './business-settings.service';
import { BusinessSettingsResponseDto } from './dto/business-settings-response.dto';
import { UpdateBusinessSettingsDto } from './dto/update-business-settings.dto';

type BusinessSettingsOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('business-settings')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('business-settings')
export class BusinessSettingsController {
  constructor(
    private readonly businessSettingsService: BusinessSettingsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get business settings',
    description:
      'Returns the current business-level configuration. Technical runtime configuration still lives in environment variables.',
  })
  @ApiOkResponse({
    description: 'Returns the current business settings.',
    type: BusinessSettingsResponseDto,
  })
  findCurrent() {
    return this.businessSettingsService.findCurrent();
  }

  @Patch()
  @ApiOperation({
    summary: 'Update business settings',
    description:
      'ADMIN-only when AUTH_ENABLED=1. Updates business-level configuration stored in the database; technical runtime configuration remains in environment variables.',
  })
  @ApiOkResponse({
    description: 'Updates and returns the current business settings.',
    type: BusinessSettingsResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid business settings payload.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to update business settings.',
  })
  @Roles(UserRole.ADMIN)
  updateCurrent(
    @Body() input: UpdateBusinessSettingsDto,
    @Req() request: RequestWithContext,
  ) {
    return this.businessSettingsService.updateCurrent(
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): BusinessSettingsOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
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
