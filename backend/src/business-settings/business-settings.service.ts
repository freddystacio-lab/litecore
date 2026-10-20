import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PresetLabelKey, PresetId } from '../presets/preset.types';
import { PresetsService } from '../presets/presets.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { UpdateBusinessSettingsDto } from './dto/update-business-settings.dto';

const BUSINESS_SETTINGS_ID = 'default';

type PrivacyListItem = {
  active: boolean;
  description?: string | null;
  name: string;
};

type PrivacyProviderItem = {
  active: boolean;
  dataCategories: string | null;
  name: string;
  purpose: string | null;
};

export type BusinessPrivacySettings = {
  activePurposes: PrivacyListItem[];
  communicationChannels: Array<{
    active: boolean;
    name: string;
    purpose: string | null;
  }>;
  externalProviders: PrivacyProviderItem[];
  policyLastUpdatedAt: string | null;
  policyVersion: string | null;
  privacyContactEmail: string | null;
  privacyContactName: string | null;
  retentionSummary: string | null;
  rightsRequestInstructions: string | null;
};

const DEFAULT_PRIVACY_SETTINGS: BusinessPrivacySettings = {
  activePurposes: [],
  communicationChannels: [],
  externalProviders: [],
  policyLastUpdatedAt: null,
  policyVersion: null,
  privacyContactEmail: null,
  privacyContactName: null,
  retentionSummary: null,
  rightsRequestInstructions: null,
};

const businessSettingsSelect = {
  id: true,
  businessName: true,
  contactEmail: true,
  contactPhone: true,
  contactAddress: true,
  currencyCode: true,
  timeZone: true,
  logoUrl: true,
  primaryColor: true,
  secondaryColor: true,
  tutorDisplayName: true,
  petDisplayName: true,
  appointmentDisplayName: true,
  serviceDisplayName: true,
  clinicalRecordDisplayName: true,
  reminderDisplayName: true,
  agendaModuleEnabled: true,
  inventoryModuleEnabled: true,
  reportsModuleEnabled: true,
  salesModuleEnabled: true,
  customFieldsModuleEnabled: true,
  paymentsModuleEnabled: true,
  documentsModuleEnabled: true,
  quotesModuleEnabled: true,
  twoFactorRequired: true,
  captchaRequired: true,
  passwordResetEnabled: true,
  privacySettings: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BusinessSettingsSelect;

type BusinessSettingsEntity = Prisma.BusinessSettingsGetPayload<{
  select: typeof businessSettingsSelect;
}>;

type BusinessSettingsOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type BusinessSettingsUpdateData = Partial<
  Pick<
    Prisma.BusinessSettingsUncheckedCreateInput,
    | 'businessName'
    | 'contactEmail'
    | 'contactPhone'
    | 'contactAddress'
    | 'currencyCode'
    | 'timeZone'
    | 'primaryColor'
    | 'secondaryColor'
    | 'tutorDisplayName'
    | 'petDisplayName'
    | 'appointmentDisplayName'
    | 'serviceDisplayName'
    | 'clinicalRecordDisplayName'
    | 'reminderDisplayName'
    | 'agendaModuleEnabled'
    | 'inventoryModuleEnabled'
    | 'reportsModuleEnabled'
    | 'salesModuleEnabled'
    | 'customFieldsModuleEnabled'
    | 'paymentsModuleEnabled'
    | 'documentsModuleEnabled'
    | 'quotesModuleEnabled'
    | 'twoFactorRequired'
    | 'captchaRequired'
    | 'passwordResetEnabled'
    | 'privacySettings'
  >
>;

export type BusinessSettingsResponse = {
  id: string;
  presetId: PresetId;
  businessName: string;
  contact: {
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  localization: {
    currencyCode: string;
    timeZone: string;
  };
  branding: {
    logoUrl: string | null;
    primaryColor: string | null;
    secondaryColor: string | null;
  };
  labels: {
    tutor: string;
    pet: string;
    appointment: string;
    service: string;
    clinicalRecord: string;
    reminder: string;
  };
  resolvedLabels: Record<
    PresetLabelKey,
    {
      plural: string;
      singular: string;
    }
  >;
  modules: {
    agenda: boolean;
    inventory: boolean;
    reports: boolean;
    sales: boolean;
    customFields: boolean;
    payments: boolean;
    documents: boolean;
    quotes: boolean;
  };
  security: {
    twoFactorRequired: boolean;
    captchaRequired: boolean;
    passwordResetEnabled: boolean;
    unsupportedConfiguredFeatures: string[];
  };
  privacySettings: BusinessPrivacySettings;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class BusinessSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presets: PresetsService,
    private readonly systemEvents: SystemEventsService,
  ) {}

  async findCurrent(): Promise<BusinessSettingsResponse> {
    const settings = await this.prisma.businessSettings.upsert({
      where: {
        id: BUSINESS_SETTINGS_ID,
      },
      update: {},
      create: {
        id: BUSINESS_SETTINGS_ID,
      },
      select: businessSettingsSelect,
    });

    return this.toResponse(settings);
  }

  async updateCurrent(
    input: UpdateBusinessSettingsDto,
    context?: BusinessSettingsOperationContext,
  ): Promise<BusinessSettingsResponse> {
    if (input.security?.twoFactorRequired === true || input.security?.captchaRequired === true) {
      throw new BadRequestException({
        code: 'SECURITY_FEATURE_UNAVAILABLE',
        message: 'Two-factor authentication and CAPTCHA are not available. These settings can only be disabled.',
      });
    }

    if (input.localization?.timeZone !== undefined) {
      this.assertValidTimeZone(input.localization.timeZone);
    }

    const currentSettings =
      input.privacySettings !== undefined
        ? await this.prisma.businessSettings.findUnique({
            where: {
              id: BUSINESS_SETTINGS_ID,
            },
            select: {
              privacySettings: true,
            },
          })
        : null;
    const { changedFields, data, privacyChangedFields, privacySettings } =
      this.buildUpdateData(
        input,
        this.normalizePrivacySettings(currentSettings?.privacySettings),
      );

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'BUSINESS_SETTINGS_UPDATE_EMPTY',
        message: 'Provide at least one business settings field to update.',
      });
    }

    const settings = await this.prisma.businessSettings.upsert({
      where: {
        id: BUSINESS_SETTINGS_ID,
      },
      update: data,
      create: {
        id: BUSINESS_SETTINGS_ID,
        ...data,
      },
      select: businessSettingsSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'business_settings.updated',
      message: 'Business settings updated.',
      actorUserId: context?.actorUserId,
      entityType: 'BusinessSettings',
      entityId: settings.id,
      layer: 'service',
      module: 'business-settings',
      context,
      metadata: {
        changedFields,
      },
    });

    if (privacySettings) {
      await this.systemEvents.recordAudit({
        action: 'business_settings.privacy_updated',
        message: 'Business privacy settings updated.',
        actorUserId: context?.actorUserId,
        entityType: 'BusinessSettings',
        entityId: settings.id,
        layer: 'service',
        module: 'business-settings',
        context,
        metadata: {
          changedFields: privacyChangedFields,
          channelsCount: privacySettings.communicationChannels.length,
          hasPrivacyContactEmail: Boolean(
            privacySettings.privacyContactEmail,
          ),
          providersCount: privacySettings.externalProviders.length,
          purposesCount: privacySettings.activePurposes.length,
        },
      });
    }

    return this.toResponse(settings);
  }

  private toResponse(
    settings: BusinessSettingsEntity,
  ): BusinessSettingsResponse {
    const preset = this.presets.getDefaultPreset();
    const resolvedLabels = {
      ...preset.labels,
      booking: {
        ...preset.labels.booking,
        plural: pluralizePhrase(settings.appointmentDisplayName),
        singular: settings.appointmentDisplayName,
      },
      customer: {
        ...preset.labels.customer,
        plural: pluralizePhrase(settings.tutorDisplayName),
        singular: settings.tutorDisplayName,
      },
      reminder: {
        ...preset.labels.reminder,
        plural: pluralizePhrase(settings.reminderDisplayName),
        singular: settings.reminderDisplayName,
      },
      service: {
        ...preset.labels.service,
        plural: pluralizePhrase(settings.serviceDisplayName),
        singular: settings.serviceDisplayName,
      },
      subject: {
        ...preset.labels.subject,
        plural: pluralizePhrase(settings.petDisplayName),
        singular: settings.petDisplayName,
      },
      subjectRecord: {
        ...preset.labels.subjectRecord,
        plural: pluralizePhrase(settings.clinicalRecordDisplayName),
        singular: settings.clinicalRecordDisplayName,
      },
    };

    return {
      id: settings.id,
      presetId: preset.id,
      businessName: settings.businessName,
      contact: {
        email: settings.contactEmail,
        phone: settings.contactPhone,
        address: settings.contactAddress,
      },
      localization: {
        currencyCode: settings.currencyCode,
        timeZone: settings.timeZone,
      },
      branding: {
        logoUrl: settings.logoUrl,
        primaryColor: settings.primaryColor,
        secondaryColor: settings.secondaryColor,
      },
      labels: {
        tutor: settings.tutorDisplayName,
        pet: settings.petDisplayName,
        appointment: settings.appointmentDisplayName,
        service: settings.serviceDisplayName,
        clinicalRecord: settings.clinicalRecordDisplayName,
        reminder: settings.reminderDisplayName,
      },
      resolvedLabels,
      modules: {
        agenda: settings.agendaModuleEnabled,
        inventory: settings.inventoryModuleEnabled,
        reports: settings.reportsModuleEnabled,
        sales: settings.salesModuleEnabled,
        customFields: settings.customFieldsModuleEnabled,
        payments: settings.paymentsModuleEnabled,
        documents: settings.documentsModuleEnabled,
        quotes: settings.quotesModuleEnabled,
      },
      security: {
        twoFactorRequired: false,
        captchaRequired: false,
        unsupportedConfiguredFeatures: [
          ...(settings.twoFactorRequired ? ['twoFactorRequired'] : []),
          ...(settings.captchaRequired ? ['captchaRequired'] : []),
        ],
        passwordResetEnabled: settings.passwordResetEnabled,
      },
      privacySettings: this.normalizePrivacySettings(settings.privacySettings),
      createdAt: settings.createdAt,
      updatedAt: settings.updatedAt,
    };
  }

  private buildUpdateData(
    input: UpdateBusinessSettingsDto,
    currentPrivacySettings: BusinessPrivacySettings,
  ): {
    changedFields: string[];
    data: BusinessSettingsUpdateData;
    privacyChangedFields: string[];
    privacySettings?: BusinessPrivacySettings;
  } {
    const data: BusinessSettingsUpdateData = {};
    const changedFields: string[] = [];
    const privacyChangedFields: string[] = [];

    this.setField(data, changedFields, 'businessName', input.businessName);

    this.setField(
      data,
      changedFields,
      'contactEmail',
      input.contact?.email,
      'contact.email',
    );
    this.setField(
      data,
      changedFields,
      'contactPhone',
      input.contact?.phone,
      'contact.phone',
    );
    this.setField(
      data,
      changedFields,
      'contactAddress',
      input.contact?.address,
      'contact.address',
    );

    this.setField(
      data,
      changedFields,
      'currencyCode',
      input.localization?.currencyCode,
      'localization.currencyCode',
    );
    this.setField(
      data,
      changedFields,
      'timeZone',
      input.localization?.timeZone,
      'localization.timeZone',
    );

    this.setField(
      data,
      changedFields,
      'primaryColor',
      input.branding?.primaryColor,
      'branding.primaryColor',
    );
    this.setField(
      data,
      changedFields,
      'secondaryColor',
      input.branding?.secondaryColor,
      'branding.secondaryColor',
    );

    this.setField(
      data,
      changedFields,
      'tutorDisplayName',
      input.labels?.tutor,
      'labels.tutor',
    );
    this.setField(
      data,
      changedFields,
      'petDisplayName',
      input.labels?.pet,
      'labels.pet',
    );
    this.setField(
      data,
      changedFields,
      'appointmentDisplayName',
      input.labels?.appointment,
      'labels.appointment',
    );
    this.setField(
      data,
      changedFields,
      'serviceDisplayName',
      input.labels?.service,
      'labels.service',
    );
    this.setField(
      data,
      changedFields,
      'clinicalRecordDisplayName',
      input.labels?.clinicalRecord,
      'labels.clinicalRecord',
    );
    this.setField(
      data,
      changedFields,
      'reminderDisplayName',
      input.labels?.reminder,
      'labels.reminder',
    );

    this.setField(
      data,
      changedFields,
      'agendaModuleEnabled',
      input.modules?.agenda,
      'modules.agenda',
    );
    this.setField(
      data,
      changedFields,
      'inventoryModuleEnabled',
      input.modules?.inventory,
      'modules.inventory',
    );
    this.setField(
      data,
      changedFields,
      'reportsModuleEnabled',
      input.modules?.reports,
      'modules.reports',
    );
    this.setField(
      data,
      changedFields,
      'salesModuleEnabled',
      input.modules?.sales,
      'modules.sales',
    );
    this.setField(
      data,
      changedFields,
      'customFieldsModuleEnabled',
      input.modules?.customFields,
      'modules.customFields',
    );
    this.setField(
      data,
      changedFields,
      'paymentsModuleEnabled',
      input.modules?.payments,
      'modules.payments',
    );
    this.setField(
      data,
      changedFields,
      'documentsModuleEnabled',
      input.modules?.documents,
      'modules.documents',
    );
    this.setField(
      data,
      changedFields,
      'quotesModuleEnabled',
      input.modules?.quotes,
      'modules.quotes',
    );

    this.setField(
      data,
      changedFields,
      'twoFactorRequired',
      input.security?.twoFactorRequired,
      'security.twoFactorRequired',
    );
    this.setField(
      data,
      changedFields,
      'captchaRequired',
      input.security?.captchaRequired,
      'security.captchaRequired',
    );
    this.setField(
      data,
      changedFields,
      'passwordResetEnabled',
      input.security?.passwordResetEnabled,
      'security.passwordResetEnabled',
    );

    if (input.privacySettings !== undefined) {
      const nextPrivacySettings = this.mergePrivacySettings(
        currentPrivacySettings,
        input.privacySettings,
      );
      data.privacySettings = nextPrivacySettings as Prisma.InputJsonValue;
      changedFields.push('privacySettings');
      privacyChangedFields.push(
        ...Object.keys(input.privacySettings).map(
          (field) => `privacySettings.${field}`,
        ),
      );
    }

    return {
      changedFields,
      data,
      privacyChangedFields,
      privacySettings:
        input.privacySettings !== undefined
          ? (data.privacySettings as BusinessPrivacySettings)
          : undefined,
    };
  }

  private mergePrivacySettings(
    currentSettings: BusinessPrivacySettings,
    input: NonNullable<UpdateBusinessSettingsDto['privacySettings']>,
  ): BusinessPrivacySettings {
    return {
      ...currentSettings,
      activePurposes:
        input.activePurposes !== undefined
          ? input.activePurposes.map((item) => ({
              active: item.active,
              description: item.description ?? null,
              name: item.name,
            }))
          : currentSettings.activePurposes,
      communicationChannels:
        input.communicationChannels !== undefined
          ? input.communicationChannels.map((item) => ({
              active: item.active,
              name: item.name,
              purpose: item.purpose ?? null,
            }))
          : currentSettings.communicationChannels,
      externalProviders:
        input.externalProviders !== undefined
          ? input.externalProviders.map((item) => ({
              active: item.active,
              dataCategories: item.dataCategories ?? null,
              name: item.name,
              purpose: item.purpose ?? null,
            }))
          : currentSettings.externalProviders,
      policyLastUpdatedAt:
        input.policyLastUpdatedAt !== undefined
          ? input.policyLastUpdatedAt
          : currentSettings.policyLastUpdatedAt,
      policyVersion:
        input.policyVersion !== undefined
          ? input.policyVersion
          : currentSettings.policyVersion,
      privacyContactEmail:
        input.privacyContactEmail !== undefined
          ? input.privacyContactEmail
          : currentSettings.privacyContactEmail,
      privacyContactName:
        input.privacyContactName !== undefined
          ? input.privacyContactName
          : currentSettings.privacyContactName,
      retentionSummary:
        input.retentionSummary !== undefined
          ? input.retentionSummary
          : currentSettings.retentionSummary,
      rightsRequestInstructions:
        input.rightsRequestInstructions !== undefined
          ? input.rightsRequestInstructions
          : currentSettings.rightsRequestInstructions,
    };
  }

  private normalizePrivacySettings(
    value: Prisma.JsonValue | undefined,
  ): BusinessPrivacySettings {
    if (!isRecord(value)) {
      return DEFAULT_PRIVACY_SETTINGS;
    }

    return {
      activePurposes: this.normalizePrivacyList(value.activePurposes, false),
      communicationChannels: this.normalizePrivacyChannels(
        value.communicationChannels,
      ),
      externalProviders: this.normalizePrivacyProviders(
        value.externalProviders,
      ),
      policyLastUpdatedAt: nullableString(value.policyLastUpdatedAt),
      policyVersion: nullableString(value.policyVersion),
      privacyContactEmail: nullableString(value.privacyContactEmail),
      privacyContactName: nullableString(value.privacyContactName),
      retentionSummary: nullableString(value.retentionSummary),
      rightsRequestInstructions: nullableString(
        value.rightsRequestInstructions,
      ),
    };
  }

  private normalizePrivacyList(
    value: unknown,
    usePurpose: boolean,
  ): PrivacyListItem[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.flatMap((item) => {
      if (!isRecord(item) || typeof item.name !== 'string') {
        return [];
      }

      return [
        {
          active: typeof item.active === 'boolean' ? item.active : true,
          description: usePurpose
            ? nullableString(item.purpose)
            : nullableString(item.description),
          name: item.name,
        },
      ];
    });
  }

  private normalizePrivacyChannels(
    value: unknown,
  ): BusinessPrivacySettings['communicationChannels'] {
    return this.normalizePrivacyList(value, true).map((item) => ({
      active: item.active,
      name: item.name,
      purpose: item.description ?? null,
    }));
  }

  private normalizePrivacyProviders(value: unknown): PrivacyProviderItem[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.flatMap((item) => {
      if (!isRecord(item) || typeof item.name !== 'string') {
        return [];
      }

      return [
        {
          active: typeof item.active === 'boolean' ? item.active : true,
          dataCategories: nullableString(item.dataCategories),
          name: item.name,
          purpose: nullableString(item.purpose),
        },
      ];
    });
  }

  private setField<K extends keyof BusinessSettingsUpdateData>(
    data: BusinessSettingsUpdateData,
    changedFields: string[],
    field: K,
    value: BusinessSettingsUpdateData[K] | undefined,
    publicField: string = String(field),
  ): void {
    if (value === undefined) {
      return;
    }

    data[field] = value;
    changedFields.push(String(publicField));
  }

  private assertValidTimeZone(timeZone: string): void {
    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone,
      });
    } catch {
      throw new BadRequestException({
        code: 'BUSINESS_SETTINGS_TIME_ZONE_INVALID',
        message: 'Business settings timeZone must be a valid IANA time zone.',
      });
    }
  }
}

function pluralizePhrase(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => pluralizeWord(word))
    .join(' ');
}

function pluralizeWord(word: string) {
  const lowerWord = word.toLocaleLowerCase('es-CL');

  if (lowerWord.endsWith('s') || lowerWord.endsWith('x')) {
    return word;
  }

  if (lowerWord.endsWith('z')) {
    return `${word.slice(0, -1)}ces`;
  }

  if (/[aeiou]$/i.test(word)) {
    return `${word}s`;
  }

  return `${word}es`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}
