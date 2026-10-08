import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  CustomFieldEntityType,
  CustomFieldType,
  Prisma,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateCustomFieldDefinitionDto } from './dto/create-custom-field-definition.dto';
import { ListCustomFieldDefinitionsQueryDto } from './dto/list-custom-field-definitions-query.dto';
import { SetCustomFieldValuesDto } from './dto/set-custom-field-values.dto';
import { UpdateCustomFieldDefinitionDto } from './dto/update-custom-field-definition.dto';

const customFieldDefinitionSelect = {
  id: true,
  entityType: true,
  key: true,
  label: true,
  fieldType: true,
  required: true,
  active: true,
  options: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CustomFieldDefinitionSelect;

const customFieldValueSelect = {
  id: true,
  fieldDefinitionId: true,
  entityType: true,
  entityId: true,
  value: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CustomFieldValueSelect;

const entityTypeToSystemEventEntityType: Record<CustomFieldEntityType, string> =
  {
    [CustomFieldEntityType.TUTOR]: 'Tutor',
    [CustomFieldEntityType.CUSTOMER]: 'Tutor',
    [CustomFieldEntityType.PET]: 'Pet',
    [CustomFieldEntityType.SUBJECT]: 'Pet',
    [CustomFieldEntityType.APPOINTMENT]: 'Appointment',
    [CustomFieldEntityType.BOOKING]: 'Appointment',
    [CustomFieldEntityType.SERVICE]: 'Service',
    [CustomFieldEntityType.CLINICAL_RECORD]: 'ClinicalRecord',
    [CustomFieldEntityType.SUBJECT_RECORD]: 'ClinicalRecord',
    [CustomFieldEntityType.REMINDER]: 'Reminder',
  };

const entityTypeToActivityLogEntityType: Record<
  CustomFieldEntityType,
  ActivityLogEntityType
> = {
  [CustomFieldEntityType.TUTOR]: ActivityLogEntityType.TUTOR,
  [CustomFieldEntityType.CUSTOMER]: ActivityLogEntityType.CUSTOMER,
  [CustomFieldEntityType.PET]: ActivityLogEntityType.PET,
  [CustomFieldEntityType.SUBJECT]: ActivityLogEntityType.SUBJECT,
  [CustomFieldEntityType.APPOINTMENT]: ActivityLogEntityType.APPOINTMENT,
  [CustomFieldEntityType.BOOKING]: ActivityLogEntityType.BOOKING,
  [CustomFieldEntityType.SERVICE]: ActivityLogEntityType.SERVICE,
  [CustomFieldEntityType.CLINICAL_RECORD]:
    ActivityLogEntityType.CLINICAL_RECORD,
  [CustomFieldEntityType.SUBJECT_RECORD]:
    ActivityLogEntityType.SUBJECT_RECORD,
  [CustomFieldEntityType.REMINDER]: ActivityLogEntityType.REMINDER,
};

type CustomFieldDefinitionEntity = Prisma.CustomFieldDefinitionGetPayload<{
  select: typeof customFieldDefinitionSelect;
}>;

type CustomFieldValueEntity = Prisma.CustomFieldValueGetPayload<{
  select: typeof customFieldValueSelect;
}>;

export type CustomFieldDefinitionResponse = Omit<
  CustomFieldDefinitionEntity,
  'options'
> & {
  options: string[] | null;
};

type CustomFieldStoredValue = string | number | boolean;

type CustomFieldValueItemResponse = {
  definition: CustomFieldDefinitionResponse;
  valueId: string | null;
  value: CustomFieldStoredValue | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type CustomFieldValuesResponse = {
  entityType: CustomFieldEntityType;
  entityId: string;
  values: CustomFieldValueItemResponse[];
};

type CustomFieldOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type NormalizedFieldValue = {
  definition: CustomFieldDefinitionEntity;
  value: CustomFieldStoredValue | null;
};

@Injectable()
export class CustomFieldsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAllDefinitions(
    query: ListCustomFieldDefinitionsQueryDto,
  ): Promise<CustomFieldDefinitionResponse[]> {
    return this.prisma.customFieldDefinition
      .findMany({
        where: {
          entityType: query.entityType,
          active: query.active,
        },
        select: customFieldDefinitionSelect,
        orderBy: [
          {
            entityType: 'asc',
          },
          {
            sortOrder: 'asc',
          },
          {
            label: 'asc',
          },
          {
            createdAt: 'desc',
          },
        ],
      })
      .then((definitions) =>
        definitions.map((definition) => this.toDefinitionResponse(definition)),
      );
  }

  async findOneDefinition(id: string): Promise<CustomFieldDefinitionResponse> {
    const definition = await this.getExistingDefinition(id);
    return this.toDefinitionResponse(definition);
  }

  async createDefinition(
    input: CreateCustomFieldDefinitionDto,
    context?: CustomFieldOperationContext,
  ): Promise<CustomFieldDefinitionResponse> {
    const options = this.normalizeOptions(input.fieldType, input.options);

    await this.ensureDefinitionKeyAvailable(input.entityType, input.key);

    const definition = await this.prisma.customFieldDefinition.create({
      data: {
        entityType: input.entityType,
        key: input.key,
        label: input.label,
        fieldType: input.fieldType,
        required: input.required ?? false,
        active: input.active ?? true,
        options: options ?? Prisma.DbNull,
        sortOrder: input.sortOrder ?? 0,
      },
      select: customFieldDefinitionSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'custom_field_definition.created',
      message: 'Custom field definition created.',
      actorUserId: context?.actorUserId,
      entityType: 'CustomFieldDefinition',
      entityId: definition.id,
      layer: 'service',
      module: 'custom-fields',
      context,
      metadata: {
        customFieldEntityType: definition.entityType,
        key: definition.key,
        fieldType: definition.fieldType,
        required: definition.required,
        active: definition.active,
        optionsCount: this.toOptionsArray(definition.options)?.length ?? 0,
        sortOrder: definition.sortOrder,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOM_FIELD,
      entityId: definition.id,
      actorUserId: context?.actorUserId,
      action: 'custom_field_definition.created',
      title: 'Se creo un campo personalizado.',
      metadata: {
        customFieldEntityType: definition.entityType,
        key: definition.key,
        fieldType: definition.fieldType,
        required: definition.required,
        active: definition.active,
        optionsCount: this.toOptionsArray(definition.options)?.length ?? 0,
        sortOrder: definition.sortOrder,
      },
    });

    return this.toDefinitionResponse(definition);
  }

  async updateDefinition(
    id: string,
    input: UpdateCustomFieldDefinitionDto,
    context?: CustomFieldOperationContext,
  ): Promise<CustomFieldDefinitionResponse> {
    const currentDefinition = await this.getExistingDefinition(id);
    const data: Prisma.CustomFieldDefinitionUpdateInput = {};
    const changedFields: string[] = [];

    if (
      input.entityType !== undefined &&
      input.entityType !== currentDefinition.entityType
    ) {
      data.entityType = input.entityType;
      changedFields.push('entityType');
    }

    if (input.key !== undefined && input.key !== currentDefinition.key) {
      data.key = input.key;
      changedFields.push('key');
    }

    if (input.label !== undefined && input.label !== currentDefinition.label) {
      data.label = input.label;
      changedFields.push('label');
    }

    if (
      input.fieldType !== undefined &&
      input.fieldType !== currentDefinition.fieldType
    ) {
      data.fieldType = input.fieldType;
      changedFields.push('fieldType');
    }

    if (
      input.required !== undefined &&
      input.required !== currentDefinition.required
    ) {
      data.required = input.required;
      changedFields.push('required');
    }

    if (
      input.active !== undefined &&
      input.active !== currentDefinition.active
    ) {
      data.active = input.active;
      changedFields.push('active');
    }

    if (
      input.sortOrder !== undefined &&
      input.sortOrder !== currentDefinition.sortOrder
    ) {
      data.sortOrder = input.sortOrder;
      changedFields.push('sortOrder');
    }

    const nextEntityType = input.entityType ?? currentDefinition.entityType;
    const nextKey = input.key ?? currentDefinition.key;
    const nextFieldType = input.fieldType ?? currentDefinition.fieldType;

    if (input.options !== undefined) {
      data.options =
        this.normalizeOptions(nextFieldType, input.options) ?? Prisma.DbNull;
      changedFields.push('options');
    } else if (input.fieldType !== undefined) {
      data.options =
        nextFieldType === CustomFieldType.SELECT
          ? (this.normalizeOptions(
              nextFieldType,
              this.toOptionsArray(currentDefinition.options),
            ) ?? Prisma.DbNull)
          : Prisma.DbNull;
      changedFields.push('options');
    }

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_DEFINITION_UPDATE_EMPTY',
        message: 'Provide at least one custom field definition field to update.',
      });
    }

    const immutableFieldsChanged = changedFields.some((field) =>
      ['entityType', 'key', 'fieldType'].includes(field),
    );

    if (immutableFieldsChanged) {
      await this.ensureDefinitionHasNoValues(id);
    }

    await this.ensureDefinitionKeyAvailable(nextEntityType, nextKey, id);

    if (changedFields.includes('options') && nextFieldType === CustomFieldType.SELECT) {
      await this.ensureOptionsKeepExistingValues(
        id,
        this.normalizeOptions(
          nextFieldType,
          input.options ?? this.toOptionsArray(currentDefinition.options),
        ),
      );
    }

    const definition = await this.prisma.customFieldDefinition.update({
      where: {
        id,
      },
      data,
      select: customFieldDefinitionSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'custom_field_definition.updated',
      message: 'Custom field definition updated.',
      actorUserId: context?.actorUserId,
      entityType: 'CustomFieldDefinition',
      entityId: definition.id,
      layer: 'service',
      module: 'custom-fields',
      context,
      metadata: {
        customFieldEntityType: definition.entityType,
        key: definition.key,
        fieldType: definition.fieldType,
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOM_FIELD,
      entityId: definition.id,
      actorUserId: context?.actorUserId,
      action: 'custom_field_definition.updated',
      title: 'Se actualizo un campo personalizado.',
      metadata: {
        customFieldEntityType: definition.entityType,
        key: definition.key,
        fieldType: definition.fieldType,
        changedFields,
      },
    });

    return this.toDefinitionResponse(definition);
  }

  async removeDefinition(
    id: string,
    context?: CustomFieldOperationContext,
  ): Promise<CustomFieldDefinitionResponse> {
    const currentDefinition = await this.getExistingDefinition(id);
    const valuesCount = await this.countDefinitionValues(id);

    if (valuesCount > 0) {
      const definition = await this.prisma.customFieldDefinition.update({
        where: {
          id,
        },
        data: {
          active: false,
        },
        select: customFieldDefinitionSelect,
      });

      await this.systemEvents.recordAudit({
        action: 'custom_field_definition.deactivated',
        message:
          'Custom field definition deactivated because it already has values.',
        actorUserId: context?.actorUserId,
        entityType: 'CustomFieldDefinition',
        entityId: definition.id,
        layer: 'service',
        module: 'custom-fields',
        context,
        metadata: {
          customFieldEntityType: definition.entityType,
          key: definition.key,
          fieldType: definition.fieldType,
          deleteMode: 'deactivate',
          valuesCount,
        },
      });

      await this.activityLogs.record({
        entityType: ActivityLogEntityType.CUSTOM_FIELD,
        entityId: definition.id,
        actorUserId: context?.actorUserId,
        action: 'custom_field_definition.deactivated',
        title: 'Se desactivo un campo personalizado.',
        metadata: {
          customFieldEntityType: definition.entityType,
          key: definition.key,
          fieldType: definition.fieldType,
          deleteMode: 'deactivate',
          valuesCount,
        },
      });

      return this.toDefinitionResponse(definition);
    }

    const definition = await this.prisma.customFieldDefinition.delete({
      where: {
        id,
      },
      select: customFieldDefinitionSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'custom_field_definition.deleted',
      message: 'Custom field definition deleted.',
      actorUserId: context?.actorUserId,
      entityType: 'CustomFieldDefinition',
      entityId: currentDefinition.id,
      layer: 'service',
      module: 'custom-fields',
      context,
      metadata: {
        customFieldEntityType: currentDefinition.entityType,
        key: currentDefinition.key,
        fieldType: currentDefinition.fieldType,
        deleteMode: 'physical',
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOM_FIELD,
      entityId: currentDefinition.id,
      actorUserId: context?.actorUserId,
      action: 'custom_field_definition.deleted',
      title: 'Se elimino un campo personalizado.',
      metadata: {
        customFieldEntityType: currentDefinition.entityType,
        key: currentDefinition.key,
        fieldType: currentDefinition.fieldType,
        deleteMode: 'physical',
      },
    });

    return this.toDefinitionResponse(definition);
  }

  async findValues(
    entityType: CustomFieldEntityType,
    entityId: string,
  ): Promise<CustomFieldValuesResponse> {
    await this.ensureBusinessEntityExists(entityType, entityId);

    const definitions = await this.findActiveDefinitionsForEntity(entityType);
    const values = await this.findValuesForDefinitions(
      entityType,
      entityId,
      definitions.map((definition) => definition.id),
    );

    return this.toValuesResponse(entityType, entityId, definitions, values);
  }

  async setValues(
    entityType: CustomFieldEntityType,
    entityId: string,
    input: SetCustomFieldValuesDto,
    context?: CustomFieldOperationContext,
  ): Promise<CustomFieldValuesResponse> {
    this.assertValuesPayload(input.values);
    await this.ensureBusinessEntityExists(entityType, entityId);

    const definitions = await this.findActiveDefinitionsForEntity(entityType);
    const valuesByKey = input.values;
    const definitionsByKey = new Map(
      definitions.map((definition) => [definition.key, definition]),
    );

    this.ensureIncomingKeysExist(valuesByKey, definitionsByKey);

    const normalizedValues = definitions.map((definition) =>
      this.normalizeIncomingValue(
        definition,
        this.hasOwnValue(valuesByKey, definition.key)
          ? valuesByKey[definition.key]
          : undefined,
      ),
    );
    const existingValues = await this.findValuesForDefinitions(
      entityType,
      entityId,
      definitions.map((definition) => definition.id),
    );
    const existingValueByDefinitionId = new Map(
      existingValues.map((value) => [value.fieldDefinitionId, value]),
    );

    const valuesToSave = normalizedValues.filter(
      (item): item is NormalizedFieldValue & { value: CustomFieldStoredValue } =>
        item.value !== null,
    );
    const definitionsToClear = normalizedValues
      .filter((item) => item.value === null)
      .map((item) => item.definition);
    const createdKeys = valuesToSave
      .filter((item) => !existingValueByDefinitionId.has(item.definition.id))
      .map((item) => item.definition.key);
    const updatedKeys = valuesToSave
      .filter((item) => {
        const existingValue = existingValueByDefinitionId.get(
          item.definition.id,
        );
        return (
          existingValue !== undefined &&
          this.toResponseValue(existingValue.value) !== item.value
        );
      })
      .map((item) => item.definition.key);
    const clearedKeys = definitionsToClear
      .filter((definition) => existingValueByDefinitionId.has(definition.id))
      .map((definition) => definition.key);

    await this.prisma.$transaction([
      ...(definitionsToClear.length > 0
        ? [
            this.prisma.customFieldValue.deleteMany({
              where: {
                entityType,
                entityId,
                fieldDefinitionId: {
                  in: definitionsToClear.map((definition) => definition.id),
                },
              },
            }),
          ]
        : []),
      ...valuesToSave.map((item) =>
        this.prisma.customFieldValue.upsert({
          where: {
            fieldDefinitionId_entityType_entityId: {
              fieldDefinitionId: item.definition.id,
              entityType,
              entityId,
            },
          },
          create: {
            fieldDefinitionId: item.definition.id,
            entityType,
            entityId,
            value: item.value,
          },
          update: {
            value: item.value,
          },
        }),
      ),
    ]);

    await this.systemEvents.recordAudit({
      action: 'custom_field_values.updated',
      message: 'Custom field values updated.',
      actorUserId: context?.actorUserId,
      entityType: entityTypeToSystemEventEntityType[entityType],
      entityId,
      layer: 'service',
      module: 'custom-fields',
      context,
      metadata: {
        customFieldEntityType: entityType,
        createdKeys,
        updatedKeys,
        clearedKeys,
        savedCount: valuesToSave.length,
        createdCount: createdKeys.length,
        updatedCount: updatedKeys.length,
        clearedCount: clearedKeys.length,
      },
    });

    await this.activityLogs.record({
      entityType: entityTypeToActivityLogEntityType[entityType],
      entityId,
      actorUserId: context?.actorUserId,
      action: 'custom_field_values.updated',
      title: 'Se actualizaron campos personalizados.',
      metadata: {
        customFieldEntityType: entityType,
        savedCount: valuesToSave.length,
        createdCount: createdKeys.length,
        updatedCount: updatedKeys.length,
        clearedCount: clearedKeys.length,
      },
    });

    return this.findValues(entityType, entityId);
  }

  private async getExistingDefinition(
    id: string,
  ): Promise<CustomFieldDefinitionEntity> {
    const definition = await this.prisma.customFieldDefinition.findUnique({
      where: {
        id,
      },
      select: customFieldDefinitionSelect,
    });

    if (!definition) {
      throw new NotFoundException({
        code: 'CUSTOM_FIELD_DEFINITION_NOT_FOUND',
        message: 'Custom field definition not found.',
      });
    }

    return definition;
  }

  private async ensureDefinitionKeyAvailable(
    entityType: CustomFieldEntityType,
    key: string,
    ignoredDefinitionId?: string,
  ): Promise<void> {
    const definition = await this.prisma.customFieldDefinition.findUnique({
      where: {
        entityType_key: {
          entityType,
          key,
        },
      },
      select: {
        id: true,
      },
    });

    if (definition && definition.id !== ignoredDefinitionId) {
      throw new ConflictException({
        code: 'CUSTOM_FIELD_KEY_ALREADY_EXISTS',
        message:
          'Another custom field definition already uses this key for the entity type.',
      });
    }
  }

  private async ensureDefinitionHasNoValues(
    definitionId: string,
  ): Promise<void> {
    const valuesCount = await this.countDefinitionValues(definitionId);

    if (valuesCount > 0) {
      throw new ConflictException({
        code: 'CUSTOM_FIELD_DEFINITION_HAS_VALUES',
        message:
          'Custom field entityType, key, or fieldType cannot change after values exist.',
        details: {
          valuesCount,
        },
      });
    }
  }

  private countDefinitionValues(definitionId: string): Promise<number> {
    return this.prisma.customFieldValue.count({
      where: {
        fieldDefinitionId: definitionId,
      },
    });
  }

  private async ensureOptionsKeepExistingValues(
    definitionId: string,
    options: string[] | null,
  ): Promise<void> {
    const allowedOptions = new Set(options ?? []);
    const values = await this.prisma.customFieldValue.findMany({
      where: {
        fieldDefinitionId: definitionId,
      },
      select: {
        value: true,
      },
    });

    const invalidValuesCount = values.filter(
      (item) =>
        typeof item.value !== 'string' || !allowedOptions.has(item.value),
    ).length;

    if (invalidValuesCount > 0) {
      throw new ConflictException({
        code: 'CUSTOM_FIELD_OPTIONS_BREAK_EXISTING_VALUES',
        message:
          'SELECT options cannot be changed because existing values would become invalid.',
        details: {
          invalidValuesCount,
        },
      });
    }
  }

  private normalizeOptions(
    fieldType: CustomFieldType,
    options: string[] | null | undefined,
  ): string[] | null {
    const normalizedOptions =
      options?.map((option) => option.trim()).filter(Boolean) ?? [];
    const uniqueOptions = [...new Set(normalizedOptions)];

    if (uniqueOptions.length !== normalizedOptions.length) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_SELECT_OPTIONS_DUPLICATED',
        message: 'SELECT options must be unique after trimming.',
      });
    }

    if (fieldType === CustomFieldType.SELECT) {
      if (uniqueOptions.length === 0) {
        throw new BadRequestException({
          code: 'CUSTOM_FIELD_SELECT_OPTIONS_REQUIRED',
          message: 'SELECT custom fields require at least one option.',
        });
      }

      return uniqueOptions;
    }

    if (uniqueOptions.length > 0) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_OPTIONS_ONLY_FOR_SELECT',
        message: 'Only SELECT custom fields can define options.',
      });
    }

    return null;
  }

  private async ensureBusinessEntityExists(
    entityType: CustomFieldEntityType,
    entityId: string,
  ): Promise<void> {
    const exists = await this.businessEntityExists(entityType, entityId);

    if (!exists) {
      throw new NotFoundException({
        code: 'CUSTOM_FIELD_ENTITY_NOT_FOUND',
        message: 'Entity not found for custom field values.',
        details: {
          entityType,
        },
      });
    }
  }

  private async businessEntityExists(
    entityType: CustomFieldEntityType,
    entityId: string,
  ): Promise<boolean> {
    switch (entityType) {
      case CustomFieldEntityType.CUSTOMER:
      case CustomFieldEntityType.TUTOR:
        return this.existsById(this.prisma.tutor, entityId);
      case CustomFieldEntityType.SUBJECT:
      case CustomFieldEntityType.PET:
        return this.existsById(this.prisma.pet, entityId);
      case CustomFieldEntityType.BOOKING:
      case CustomFieldEntityType.APPOINTMENT:
        return this.existsById(this.prisma.appointment, entityId);
      case CustomFieldEntityType.SERVICE:
        return this.existsById(this.prisma.service, entityId);
      case CustomFieldEntityType.SUBJECT_RECORD:
      case CustomFieldEntityType.CLINICAL_RECORD:
        return this.existsById(this.prisma.clinicalRecord, entityId);
      case CustomFieldEntityType.REMINDER:
        return this.existsById(this.prisma.reminder, entityId);
    }
  }

  private async existsById(
    delegate: {
      findUnique: (args: {
        where: { id: string };
        select: { id: true };
      }) => Promise<{ id: string } | null>;
    },
    id: string,
  ): Promise<boolean> {
    const entity = await delegate.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    return Boolean(entity);
  }

  private findActiveDefinitionsForEntity(
    entityType: CustomFieldEntityType,
  ): Promise<CustomFieldDefinitionEntity[]> {
    return this.prisma.customFieldDefinition.findMany({
      where: {
        entityType,
        active: true,
      },
      select: customFieldDefinitionSelect,
      orderBy: [
        {
          sortOrder: 'asc',
        },
        {
          label: 'asc',
        },
        {
          createdAt: 'asc',
        },
      ],
    });
  }

  private findValuesForDefinitions(
    entityType: CustomFieldEntityType,
    entityId: string,
    fieldDefinitionIds: string[],
  ): Promise<CustomFieldValueEntity[]> {
    if (fieldDefinitionIds.length === 0) {
      return Promise.resolve([]);
    }

    return this.prisma.customFieldValue.findMany({
      where: {
        entityType,
        entityId,
        fieldDefinitionId: {
          in: fieldDefinitionIds,
        },
      },
      select: customFieldValueSelect,
    });
  }

  private assertValuesPayload(values: Record<string, unknown>): void {
    if (!values || typeof values !== 'object' || Array.isArray(values)) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_VALUES_INVALID',
        message: 'Custom field values must be an object keyed by field key.',
      });
    }
  }

  private ensureIncomingKeysExist(
    valuesByKey: Record<string, unknown>,
    definitionsByKey: Map<string, CustomFieldDefinitionEntity>,
  ): void {
    const unknownKeys = Object.keys(valuesByKey).filter(
      (key) => !definitionsByKey.has(key),
    );

    if (unknownKeys.length > 0) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_UNKNOWN_KEY',
        message:
          'One or more custom field keys do not exist as active definitions for this entity type.',
        details: {
          unknownKeys,
        },
      });
    }
  }

  private normalizeIncomingValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): NormalizedFieldValue {
    const value =
      rawValue === undefined || rawValue === null
        ? null
        : this.normalizeValueForDefinition(definition, rawValue);

    if (definition.required && value === null) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_REQUIRED_VALUE_MISSING',
        message: 'Required custom field value is missing.',
        details: {
          key: definition.key,
          expectedType: definition.fieldType,
        },
      });
    }

    return {
      definition,
      value,
    };
  }

  private normalizeValueForDefinition(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): CustomFieldStoredValue | null {
    switch (definition.fieldType) {
      case CustomFieldType.TEXT:
        return this.normalizeTextValue(definition, rawValue);
      case CustomFieldType.NUMBER:
        return this.normalizeNumberValue(definition, rawValue);
      case CustomFieldType.BOOLEAN:
        return this.normalizeBooleanValue(definition, rawValue);
      case CustomFieldType.DATE:
        return this.normalizeDateValue(definition, rawValue);
      case CustomFieldType.SELECT:
        return this.normalizeSelectValue(definition, rawValue);
    }
  }

  private normalizeTextValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): string | null {
    if (typeof rawValue !== 'string') {
      this.throwTypeMismatch(definition);
    }

    const value = rawValue.trim();

    if (value.length === 0) {
      return null;
    }

    if (value.length > 1000) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_TEXT_TOO_LONG',
        message: 'TEXT custom field value cannot exceed 1000 characters.',
        details: {
          key: definition.key,
        },
      });
    }

    return value;
  }

  private normalizeNumberValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): number {
    if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
      this.throwTypeMismatch(definition);
    }

    return rawValue;
  }

  private normalizeBooleanValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): boolean {
    if (typeof rawValue !== 'boolean') {
      this.throwTypeMismatch(definition);
    }

    return rawValue;
  }

  private normalizeDateValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): string | null {
    if (typeof rawValue !== 'string') {
      this.throwTypeMismatch(definition);
    }

    const value = rawValue.trim();

    if (value.length === 0) {
      return null;
    }

    if (!this.isValidDateOnly(value)) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_DATE_INVALID',
        message: 'DATE custom field values must use YYYY-MM-DD format.',
        details: {
          key: definition.key,
        },
      });
    }

    return value;
  }

  private normalizeSelectValue(
    definition: CustomFieldDefinitionEntity,
    rawValue: unknown,
  ): string | null {
    if (typeof rawValue !== 'string') {
      this.throwTypeMismatch(definition);
    }

    const value = rawValue.trim();

    if (value.length === 0) {
      return null;
    }

    const options = this.toOptionsArray(definition.options) ?? [];

    if (!options.includes(value)) {
      throw new BadRequestException({
        code: 'CUSTOM_FIELD_SELECT_OPTION_INVALID',
        message: 'SELECT custom field value must match one configured option.',
        details: {
          key: definition.key,
        },
      });
    }

    return value;
  }

  private throwTypeMismatch(
    definition: CustomFieldDefinitionEntity,
  ): never {
    throw new BadRequestException({
      code: 'CUSTOM_FIELD_VALUE_TYPE_MISMATCH',
      message: 'Custom field value does not match its field type.',
      details: {
        key: definition.key,
        expectedType: definition.fieldType,
      },
    });
  }

  private isValidDateOnly(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }

  private toValuesResponse(
    entityType: CustomFieldEntityType,
    entityId: string,
    definitions: CustomFieldDefinitionEntity[],
    values: CustomFieldValueEntity[],
  ): CustomFieldValuesResponse {
    const valuesByDefinitionId = new Map(
      values.map((value) => [value.fieldDefinitionId, value]),
    );

    return {
      entityType,
      entityId,
      values: definitions.map((definition) => {
        const value = valuesByDefinitionId.get(definition.id);

        return {
          definition: this.toDefinitionResponse(definition),
          valueId: value?.id ?? null,
          value: value ? this.toResponseValue(value.value) : null,
          createdAt: value?.createdAt ?? null,
          updatedAt: value?.updatedAt ?? null,
        };
      }),
    };
  }

  private toDefinitionResponse(
    definition: CustomFieldDefinitionEntity,
  ): CustomFieldDefinitionResponse {
    return {
      ...definition,
      options: this.toOptionsArray(definition.options),
    };
  }

  private toOptionsArray(options: Prisma.JsonValue | null): string[] | null {
    if (!Array.isArray(options)) {
      return null;
    }

    const stringOptions = options.filter(
      (option): option is string => typeof option === 'string',
    );

    return stringOptions.length === options.length ? stringOptions : null;
  }

  private toResponseValue(
    value: Prisma.JsonValue,
  ): CustomFieldStoredValue | null {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return value;
    }

    return null;
  }

  private hasOwnValue(
    valuesByKey: Record<string, unknown>,
    key: string,
  ): boolean {
    return Object.prototype.hasOwnProperty.call(valuesByKey, key);
  }
}
