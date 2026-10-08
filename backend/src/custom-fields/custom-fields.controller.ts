import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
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
import { RequiresBusinessModule } from '../business-settings/business-module.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { CustomFieldsService } from './custom-fields.service';
import { CreateCustomFieldDefinitionDto } from './dto/create-custom-field-definition.dto';
import { CustomFieldDefinitionIdParamDto } from './dto/custom-field-definition-id-param.dto';
import { CustomFieldEntityParamDto } from './dto/custom-field-entity-param.dto';
import {
  CustomFieldDefinitionResponseDto,
  CustomFieldValuesResponseDto,
} from './dto/custom-field-response.dto';
import { ListCustomFieldDefinitionsQueryDto } from './dto/list-custom-field-definitions-query.dto';
import { SetCustomFieldValuesDto } from './dto/set-custom-field-values.dto';
import { UpdateCustomFieldDefinitionDto } from './dto/update-custom-field-definition.dto';

type CustomFieldOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('custom-fields')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@ApiConflictResponse({
  description: 'The custom fields business module is disabled.',
})
@Controller('custom-fields')
@RequiresBusinessModule('customFields')
export class CustomFieldsController {
  constructor(private readonly customFieldsService: CustomFieldsService) {}

  @Get('definitions')
  @ApiOperation({
    summary: 'List custom field definitions',
    description:
      'Returns custom field definitions, optionally filtered by entity type or active state.',
  })
  @ApiOkResponse({
    description: 'Returns custom field definitions.',
    isArray: true,
    type: CustomFieldDefinitionResponseDto,
  })
  findAllDefinitions(@Query() query: ListCustomFieldDefinitionsQueryDto) {
    return this.customFieldsService.findAllDefinitions(query);
  }

  @Get('definitions/:id')
  @ApiOperation({
    summary: 'Get one custom field definition',
  })
  @ApiParam({
    name: 'id',
    description: 'Custom field definition id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested custom field definition.',
    type: CustomFieldDefinitionResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Custom field definition not found.',
  })
  findOneDefinition(@Param() params: CustomFieldDefinitionIdParamDto) {
    return this.customFieldsService.findOneDefinition(params.id);
  }

  @Post('definitions')
  @ApiOperation({
    summary: 'Create custom field definition',
    description:
      'ADMIN-only when AUTH_ENABLED=1. SELECT fields must define non-empty options.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a custom field definition.',
    type: CustomFieldDefinitionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid definition payload.',
  })
  @ApiConflictResponse({
    description: 'Definition key already exists for this entity type.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to create definitions.',
  })
  @Roles(UserRole.ADMIN)
  createDefinition(
    @Body() input: CreateCustomFieldDefinitionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.customFieldsService.createDefinition(
      input,
      this.toOperationContext(request),
    );
  }

  @Patch('definitions/:id')
  @ApiOperation({
    summary: 'Update custom field definition',
    description:
      'ADMIN-only when AUTH_ENABLED=1. entityType, key and fieldType cannot change after values exist.',
  })
  @ApiParam({
    name: 'id',
    description: 'Custom field definition id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a custom field definition.',
    type: CustomFieldDefinitionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid definition payload.',
  })
  @ApiConflictResponse({
    description: 'Update would break existing definitions or values.',
  })
  @ApiNotFoundResponse({
    description: 'Custom field definition not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to update definitions.',
  })
  @Roles(UserRole.ADMIN)
  updateDefinition(
    @Param() params: CustomFieldDefinitionIdParamDto,
    @Body() input: UpdateCustomFieldDefinitionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.customFieldsService.updateDefinition(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete('definitions/:id')
  @ApiOperation({
    summary: 'Delete or deactivate custom field definition',
    description:
      'ADMIN-only when AUTH_ENABLED=1. Definitions without values are physically deleted; definitions with values are deactivated to preserve history.',
  })
  @ApiParam({
    name: 'id',
    description: 'Custom field definition id.',
  })
  @ApiOkResponse({
    description:
      'Returns the deleted definition, or the deactivated definition when values exist.',
    type: CustomFieldDefinitionResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Custom field definition not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete definitions.',
  })
  @Roles(UserRole.ADMIN)
  removeDefinition(
    @Param() params: CustomFieldDefinitionIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.customFieldsService.removeDefinition(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get('values/:entityType/:entityId')
  @ApiOperation({
    summary: 'List custom field values for an entity',
    description:
      'Returns every active definition for the entity type with the saved value for this concrete entity when one exists.',
  })
  @ApiParam({
    name: 'entityType',
    description: 'Entity type that owns the values.',
  })
  @ApiParam({
    name: 'entityId',
    description: 'Concrete business entity id.',
  })
  @ApiOkResponse({
    description: 'Returns active definitions and saved values for the entity.',
    type: CustomFieldValuesResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Business entity not found.',
  })
  findValues(@Param() params: CustomFieldEntityParamDto) {
    return this.customFieldsService.findValues(
      params.entityType,
      params.entityId,
    );
  }

  @Put('values/:entityType/:entityId')
  @ApiOperation({
    summary: 'Replace custom field values for an entity',
    description:
      'Validates values against active definitions. Optional fields omitted from the payload are cleared.',
  })
  @ApiParam({
    name: 'entityType',
    description: 'Entity type that owns the values.',
  })
  @ApiParam({
    name: 'entityId',
    description: 'Concrete business entity id.',
  })
  @ApiOkResponse({
    description: 'Returns the active definitions and saved values after update.',
    type: CustomFieldValuesResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid values payload or type mismatch.',
  })
  @ApiNotFoundResponse({
    description: 'Business entity not found.',
  })
  setValues(
    @Param() params: CustomFieldEntityParamDto,
    @Body() input: SetCustomFieldValuesDto,
    @Req() request: RequestWithContext,
  ) {
    return this.customFieldsService.setValues(
      params.entityType,
      params.entityId,
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): CustomFieldOperationContext {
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
