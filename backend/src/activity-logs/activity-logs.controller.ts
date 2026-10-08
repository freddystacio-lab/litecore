import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ActivityLogsService } from './activity-logs.service';
import { ActivityLogEntityParamDto } from './dto/activity-log-entity-param.dto';
import { ActivityLogResponseDto } from './dto/activity-log-response.dto';

@ApiTags('activity')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('activity')
export class ActivityLogsController {
  constructor(private readonly activityLogsService: ActivityLogsService) {}

  @Get(':entityType/:entityId')
  @ApiOperation({
    summary: 'List visible activity for an entity',
    description:
      'Returns user-facing activity history for one business entity. This is separate from SystemEvent technical audit logs.',
  })
  @ApiParam({
    name: 'entityType',
    description:
      'Entity type that owns the visible activity timeline.',
  })
  @ApiParam({
    name: 'entityId',
    description: 'Concrete business entity id.',
  })
  @ApiOkResponse({
    description: 'Returns visible activity ordered from newest to oldest.',
    isArray: true,
    type: ActivityLogResponseDto,
  })
  findByEntity(@Param() params: ActivityLogEntityParamDto) {
    return this.activityLogsService.findByEntity(
      params.entityType,
      params.entityId,
    );
  }
}

