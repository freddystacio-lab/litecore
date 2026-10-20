import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsEmail,
  IsArray,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  optionalEmailString,
  optionalHexColorString,
  optionalTrimmedString,
  trimRequiredString,
  uppercaseCodeString,
} from './business-settings-field.transforms';

class UpdateBusinessSettingsContactDto {
  @ApiPropertyOptional({
    example: 'contacto@vetlite.local',
    maxLength: 254,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalEmailString(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @ApiPropertyOptional({
    example: '+56912345678',
    maxLength: 40,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @ApiPropertyOptional({
    example: 'Santiago, Chile',
    maxLength: 200,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string | null;
}

class UpdateBusinessSettingsLocalizationDto {
  @ApiPropertyOptional({
    description: 'ISO 4217 currency code.',
    example: 'CLP',
  })
  @Transform(({ value }) => uppercaseCodeString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currencyCode?: string;

  @ApiPropertyOptional({
    description: 'IANA time zone.',
    example: 'America/Santiago',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  timeZone?: string;
}

class UpdateBusinessSettingsBrandingDto {
  @ApiPropertyOptional({
    description: 'Basic UI primary color in #RRGGBB format.',
    example: '#0f766e',
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalHexColorString(value))
  @IsOptional()
  @Matches(/^#[0-9a-f]{6}$/)
  primaryColor?: string | null;

  @ApiPropertyOptional({
    description: 'Basic UI secondary color in #RRGGBB format.',
    example: '#1d4ed8',
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalHexColorString(value))
  @IsOptional()
  @Matches(/^#[0-9a-f]{6}$/)
  secondaryColor?: string | null;
}

class UpdateBusinessSettingsLabelsDto {
  @ApiPropertyOptional({
    example: 'Tutor',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  tutor?: string;

  @ApiPropertyOptional({
    example: 'Mascota',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  pet?: string;

  @ApiPropertyOptional({
    example: 'Cita',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  appointment?: string;

  @ApiPropertyOptional({
    example: 'Servicio',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  service?: string;

  @ApiPropertyOptional({
    example: 'Ficha clinica',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  clinicalRecord?: string;

  @ApiPropertyOptional({
    example: 'Recordatorio',
    maxLength: 50,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  reminder?: string;
}

class UpdateBusinessSettingsModulesDto {
  @ApiPropertyOptional({
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  agenda?: boolean;

  @ApiPropertyOptional({
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  inventory?: boolean;

  @ApiPropertyOptional({
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  reports?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  sales?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  customFields?: boolean;

  @ApiPropertyOptional({
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  payments?: boolean;

  @ApiPropertyOptional({
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  documents?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  quotes?: boolean;
}

class UpdateBusinessSettingsSecurityDto {
  @ApiPropertyOptional({
    description: 'Only false is supported. True returns SECURITY_FEATURE_UNAVAILABLE.',
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  twoFactorRequired?: boolean;

  @ApiPropertyOptional({
    description: 'Only false is supported. True returns SECURITY_FEATURE_UNAVAILABLE.',
    example: false,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  captchaRequired?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  // Legacy preference retained for API compatibility; Auth does not enforce it.
  passwordResetEnabled?: boolean;
}

class UpdateBusinessSettingsPrivacyPurposeDto {
  @ApiPropertyOptional({
    example: 'Gestion de agenda y atenciones',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: 'Permite coordinar citas, atenciones y seguimiento operativo.',
    maxLength: 300,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @ApiPropertyOptional({
    example: true,
  })
  @IsBoolean()
  active!: boolean;
}

class UpdateBusinessSettingsPrivacyProviderDto {
  @ApiPropertyOptional({
    example: 'Proveedor de email transaccional',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: 'Envio de comunicaciones operativas.',
    maxLength: 250,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(250)
  purpose?: string | null;

  @ApiPropertyOptional({
    example: 'Email y datos minimos de contacto.',
    maxLength: 250,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(250)
  dataCategories?: string | null;

  @ApiPropertyOptional({
    example: true,
  })
  @IsBoolean()
  active!: boolean;
}

class UpdateBusinessSettingsPrivacyChannelDto {
  @ApiPropertyOptional({
    example: 'Email',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({
    example: 'Confirmaciones de citas y avisos operativos.',
    maxLength: 250,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(250)
  purpose?: string | null;

  @ApiPropertyOptional({
    example: true,
  })
  @IsBoolean()
  active!: boolean;
}

class UpdateBusinessSettingsPrivacyDto {
  @ApiPropertyOptional({
    example: 'Responsable de privacidad',
    maxLength: 120,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  privacyContactName?: string | null;

  @ApiPropertyOptional({
    example: 'privacidad@vetlite.local',
    maxLength: 254,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalEmailString(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  privacyContactEmail?: string | null;

  @ApiPropertyOptional({
    example: 'v1.0',
    maxLength: 40,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  policyVersion?: string | null;

  @ApiPropertyOptional({
    description: 'Policy update date in YYYY-MM-DD format.',
    example: '2026-07-03',
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  policyLastUpdatedAt?: string | null;

  @ApiPropertyOptional({
    type: () => [UpdateBusinessSettingsPrivacyPurposeDto],
  })
  @Type(() => UpdateBusinessSettingsPrivacyPurposeDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  activePurposes?: UpdateBusinessSettingsPrivacyPurposeDto[];

  @ApiPropertyOptional({
    type: () => [UpdateBusinessSettingsPrivacyProviderDto],
  })
  @Type(() => UpdateBusinessSettingsPrivacyProviderDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  externalProviders?: UpdateBusinessSettingsPrivacyProviderDto[];

  @ApiPropertyOptional({
    type: () => [UpdateBusinessSettingsPrivacyChannelDto],
  })
  @Type(() => UpdateBusinessSettingsPrivacyChannelDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  communicationChannels?: UpdateBusinessSettingsPrivacyChannelDto[];

  @ApiPropertyOptional({
    example: 'Conservacion segun necesidades operativas y validacion legal.',
    maxLength: 1000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  retentionSummary?: string | null;

  @ApiPropertyOptional({
    example:
      'Solicitudes al contacto de privacidad indicado. Texto sujeto a validacion legal.',
    maxLength: 1000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  rightsRequestInstructions?: string | null;
}

export class UpdateBusinessSettingsDto {
  @ApiPropertyOptional({
    example: 'VetLite Demo',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  businessName?: string;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsContactDto,
  })
  @Type(() => UpdateBusinessSettingsContactDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  contact?: UpdateBusinessSettingsContactDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsLocalizationDto,
  })
  @Type(() => UpdateBusinessSettingsLocalizationDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  localization?: UpdateBusinessSettingsLocalizationDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsBrandingDto,
  })
  @Type(() => UpdateBusinessSettingsBrandingDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  branding?: UpdateBusinessSettingsBrandingDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsLabelsDto,
  })
  @Type(() => UpdateBusinessSettingsLabelsDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  labels?: UpdateBusinessSettingsLabelsDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsModulesDto,
  })
  @Type(() => UpdateBusinessSettingsModulesDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  modules?: UpdateBusinessSettingsModulesDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsSecurityDto,
  })
  @Type(() => UpdateBusinessSettingsSecurityDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  security?: UpdateBusinessSettingsSecurityDto;

  @ApiPropertyOptional({
    type: () => UpdateBusinessSettingsPrivacyDto,
  })
  @Type(() => UpdateBusinessSettingsPrivacyDto)
  @ValidateIf((_, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  privacySettings?: UpdateBusinessSettingsPrivacyDto;
}
