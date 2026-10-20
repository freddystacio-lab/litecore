import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class BusinessSettingsContactDto {
  @ApiPropertyOptional({
    example: 'contacto@vetlite.local',
    nullable: true,
    type: String,
  })
  email!: string | null;

  @ApiPropertyOptional({
    example: '+56912345678',
    nullable: true,
    type: String,
  })
  phone!: string | null;

  @ApiPropertyOptional({
    example: 'Santiago, Chile',
    nullable: true,
    type: String,
  })
  address!: string | null;
}

class BusinessSettingsLocalizationDto {
  @ApiProperty({
    description: 'ISO 4217 currency code used by business prices.',
    example: 'CLP',
  })
  currencyCode!: string;

  @ApiProperty({
    description: 'IANA time zone used for business dates and schedules.',
    example: 'America/Santiago',
  })
  timeZone!: string;
}

class BusinessSettingsBrandingDto {
  @ApiPropertyOptional({
    example: 'https://example.com/logo.png',
    nullable: true,
    type: String,
  })
  logoUrl!: string | null;

  @ApiPropertyOptional({
    description: 'Future UI primary color in hex format.',
    example: '#2563eb',
    nullable: true,
    type: String,
  })
  primaryColor!: string | null;

  @ApiPropertyOptional({
    description: 'Future UI secondary color in hex format.',
    example: '#14b8a6',
    nullable: true,
    type: String,
  })
  secondaryColor!: string | null;
}

class BusinessSettingsLabelsDto {
  @ApiProperty({
    example: 'Tutor',
  })
  tutor!: string;

  @ApiProperty({
    example: 'Mascota',
  })
  pet!: string;

  @ApiProperty({
    example: 'Cita',
  })
  appointment!: string;

  @ApiProperty({
    example: 'Servicio',
  })
  service!: string;

  @ApiProperty({
    example: 'Ficha clinica',
  })
  clinicalRecord!: string;

  @ApiProperty({
    example: 'Recordatorio',
  })
  reminder!: string;
}

class BusinessSettingsResolvedLabelDto {
  @ApiProperty({
    example: 'Tutor',
  })
  singular!: string;

  @ApiProperty({
    example: 'Tutores',
  })
  plural!: string;
}

class BusinessSettingsResolvedLabelsDto {
  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  customer!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  subject!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  booking!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  subjectRecord!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  workSession!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  service!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  product!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  quote!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  sale!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  reminder!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  team!: BusinessSettingsResolvedLabelDto;

  @ApiProperty({
    type: () => BusinessSettingsResolvedLabelDto,
  })
  settings!: BusinessSettingsResolvedLabelDto;
}

class BusinessSettingsModulesDto {
  @ApiProperty({
    example: true,
  })
  agenda!: boolean;

  @ApiProperty({
    example: false,
  })
  inventory!: boolean;

  @ApiProperty({
    example: false,
  })
  reports!: boolean;

  @ApiProperty({
    example: true,
  })
  sales!: boolean;

  @ApiProperty({
    example: false,
  })
  customFields!: boolean;

  @ApiProperty({
    example: false,
  })
  payments!: boolean;

  @ApiProperty({
    example: false,
  })
  documents!: boolean;

  @ApiProperty({
    example: true,
  })
  quotes!: boolean;
}

class BusinessSettingsSecurityDto {
  @ApiProperty({
    description: 'Always false: two-factor authentication is not implemented.',
    example: false,
  })
  twoFactorRequired!: boolean;

  @ApiProperty({
    description:
      'Always false: CAPTCHA verification is not implemented.',
    example: false,
  })
  captchaRequired!: boolean;

  @ApiProperty({
    description: 'Legacy flags stored as true but not enforced. Save both flags as false to clear them explicitly.',
    type: [String],
    example: [],
  })
  unsupportedConfiguredFeatures!: string[];

  @ApiProperty({
    description:
        'Legacy preference only. It does not enable or disable password reset endpoints. Not an effective security control.',
    example: true,
  })
  passwordResetEnabled!: boolean;
}

class BusinessSettingsPrivacyPurposeDto {
  @ApiProperty({
    example: 'Gestion de agenda y atenciones',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Permite coordinar citas, atenciones y seguimiento operativo.',
    nullable: true,
    type: String,
  })
  description!: string | null;

  @ApiProperty({
    example: true,
  })
  active!: boolean;
}

class BusinessSettingsPrivacyProviderDto {
  @ApiProperty({
    example: 'Proveedor de email transaccional',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Envio de comunicaciones operativas.',
    nullable: true,
    type: String,
  })
  purpose!: string | null;

  @ApiPropertyOptional({
    example: 'Email y datos minimos de contacto.',
    nullable: true,
    type: String,
  })
  dataCategories!: string | null;

  @ApiProperty({
    example: true,
  })
  active!: boolean;
}

class BusinessSettingsPrivacyChannelDto {
  @ApiProperty({
    example: 'Email',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Confirmaciones de citas y avisos operativos.',
    nullable: true,
    type: String,
  })
  purpose!: string | null;

  @ApiProperty({
    example: true,
  })
  active!: boolean;
}

class BusinessSettingsPrivacyDto {
  @ApiPropertyOptional({
    example: 'Responsable de privacidad',
    nullable: true,
    type: String,
  })
  privacyContactName!: string | null;

  @ApiPropertyOptional({
    example: 'privacidad@vetlite.local',
    nullable: true,
    type: String,
  })
  privacyContactEmail!: string | null;

  @ApiPropertyOptional({
    example: 'v1.0',
    nullable: true,
    type: String,
  })
  policyVersion!: string | null;

  @ApiPropertyOptional({
    example: '2026-07-03',
    nullable: true,
    type: String,
  })
  policyLastUpdatedAt!: string | null;

  @ApiProperty({
    type: () => [BusinessSettingsPrivacyPurposeDto],
  })
  activePurposes!: BusinessSettingsPrivacyPurposeDto[];

  @ApiProperty({
    type: () => [BusinessSettingsPrivacyProviderDto],
  })
  externalProviders!: BusinessSettingsPrivacyProviderDto[];

  @ApiProperty({
    type: () => [BusinessSettingsPrivacyChannelDto],
  })
  communicationChannels!: BusinessSettingsPrivacyChannelDto[];

  @ApiPropertyOptional({
    example: 'Conservacion segun necesidades operativas y validacion legal.',
    nullable: true,
    type: String,
  })
  retentionSummary!: string | null;

  @ApiPropertyOptional({
    example:
      'Solicitudes al contacto de privacidad indicado. Texto sujeto a validacion legal.',
    nullable: true,
    type: String,
  })
  rightsRequestInstructions!: string | null;
}

export class BusinessSettingsResponseDto {
  @ApiProperty({
    example: 'default',
  })
  id!: string;

  @ApiProperty({
    description:
      'Derived preset id. Not stored in BusinessSettings yet to avoid a Prisma migration in this hito.',
    example: 'VET',
  })
  presetId!: 'VET';

  @ApiProperty({
    example: 'VetLite Demo',
  })
  businessName!: string;

  @ApiProperty({
    type: () => BusinessSettingsContactDto,
  })
  contact!: BusinessSettingsContactDto;

  @ApiProperty({
    type: () => BusinessSettingsLocalizationDto,
  })
  localization!: BusinessSettingsLocalizationDto;

  @ApiProperty({
    type: () => BusinessSettingsBrandingDto,
  })
  branding!: BusinessSettingsBrandingDto;

  @ApiProperty({
    type: () => BusinessSettingsLabelsDto,
  })
  labels!: BusinessSettingsLabelsDto;

  @ApiProperty({
    description:
      'LiteCore label registry resolved from the VET preset plus current BusinessSettings label overrides. Existing labels remains for backward compatibility.',
    type: () => BusinessSettingsResolvedLabelsDto,
  })
  resolvedLabels!: BusinessSettingsResolvedLabelsDto;

  @ApiProperty({
    type: () => BusinessSettingsModulesDto,
  })
  modules!: BusinessSettingsModulesDto;

  @ApiProperty({
    type: () => BusinessSettingsSecurityDto,
  })
  security!: BusinessSettingsSecurityDto;

  @ApiProperty({
    description:
      'Editable, non-secret privacy configuration. Text remains subject to legal validation.',
    type: () => BusinessSettingsPrivacyDto,
  })
  privacySettings!: BusinessSettingsPrivacyDto;

  @ApiProperty({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;
}
