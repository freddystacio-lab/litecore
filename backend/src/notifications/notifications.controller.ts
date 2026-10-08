import { Controller, Get, HttpCode, HttpStatus, Param, Patch, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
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
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { NotificationIdParamDto } from './dto/notification-id-param.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import {
  NotificationOperationContext,
  NotificationsService,
} from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description: 'Only ADMIN and STAFF can access internal notifications.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'List visible in-app notifications',
    description:
      'Returns notifications addressed to the current user, to the current role, or global ADMIN/system notifications for ADMIN users.',
  })
  @ApiOkResponse({ isArray: true, type: NotificationResponseDto })
  findAll(
    @Query() query: ListNotificationsQueryDto,
    @Req() request: RequestWithContext,
  ) {
    return this.notificationsService.findAll(
      query,
      this.toOperationContext(request),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get visible notification detail' })
  @ApiParam({ name: 'id', description: 'Notification id.' })
  @ApiOkResponse({ type: NotificationResponseDto })
  @ApiNotFoundResponse({ description: 'NOTIFICATION_NOT_FOUND.' })
  findOne(
    @Param() params: NotificationIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.notificationsService.findOne(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark notification as read',
    description:
      'Only visible notifications can be marked as read. DISMISSED notifications remain terminal.',
  })
  @ApiParam({ name: 'id', description: 'Notification id.' })
  @ApiOkResponse({ type: NotificationResponseDto })
  @ApiNotFoundResponse({ description: 'NOTIFICATION_NOT_FOUND.' })
  markRead(
    @Param() params: NotificationIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.notificationsService.markRead(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/dismiss')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Dismiss notification',
    description:
      'Only visible notifications can be dismissed. Dismissal is terminal for the MVP.',
  })
  @ApiParam({ name: 'id', description: 'Notification id.' })
  @ApiOkResponse({ type: NotificationResponseDto })
  @ApiNotFoundResponse({ description: 'NOTIFICATION_NOT_FOUND.' })
  dismiss(
    @Param() params: NotificationIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.notificationsService.dismiss(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): NotificationOperationContext {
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
