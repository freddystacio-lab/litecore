import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  useFieldArray,
  useForm,
  type FieldArrayWithId,
  type FieldErrors,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import { z } from 'zod';
import {
  getBusinessSettings,
  updateBusinessSettings,
  type BusinessSettings,
  type BusinessSettingsInput,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import {
  ErrorState,
  FormAlert,
  LoadingState,
  formatDateTime,
  toNullableString,
  useRedirectOnUnauthorized,
} from './resource-utils';

const optionalEmailSchema = z
  .string()
  .trim()
  .max(254, 'Maximo 254 caracteres.')
  .refine((value) => !value || z.string().email().safeParse(value).success, {
    message: 'Ingresa un email valido.',
  });

const optionalHexColorSchema = z
  .string()
  .trim()
  .refine((value) => !value || /^#[0-9a-fA-F]{6}$/.test(value), {
    message: 'Usa formato #RRGGBB.',
  });

const optionalDateSchema = z
  .string()
  .trim()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: 'Usa formato YYYY-MM-DD.',
  });

const privacyPurposeSchema = z.object({
  active: z.boolean(),
  description: z.string().trim().max(300, 'Maximo 300 caracteres.'),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa una finalidad.')
    .max(120, 'Maximo 120 caracteres.'),
});

const privacyProviderSchema = z.object({
  active: z.boolean(),
  dataCategories: z.string().trim().max(250, 'Maximo 250 caracteres.'),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa un proveedor.')
    .max(120, 'Maximo 120 caracteres.'),
  purpose: z.string().trim().max(250, 'Maximo 250 caracteres.'),
});

const privacyChannelSchema = z.object({
  active: z.boolean(),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa un canal.')
    .max(80, 'Maximo 80 caracteres.'),
  purpose: z.string().trim().max(250, 'Maximo 250 caracteres.'),
});

const settingsSchema = z.object({
  branding: z.object({
    primaryColor: optionalHexColorSchema,
    secondaryColor: optionalHexColorSchema,
  }),
  businessName: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre del negocio.')
    .max(120, 'Maximo 120 caracteres.'),
  contact: z.object({
    address: z.string().trim().max(200, 'Maximo 200 caracteres.'),
    email: optionalEmailSchema,
    phone: z.string().trim().max(40, 'Maximo 40 caracteres.'),
  }),
  labels: z.object({
    appointment: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
    clinicalRecord: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
    pet: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
    reminder: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
    service: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
    tutor: z
      .string()
      .trim()
      .min(1, 'Ingresa un label.')
      .max(50, 'Maximo 50 caracteres.'),
  }),
  localization: z.object({
    currencyCode: z.string().regex(/^[A-Z]{3}$/, 'Usa un codigo de 3 letras.'),
    timeZone: z
      .string()
      .trim()
      .min(1, 'Selecciona una zona horaria.')
      .max(80, 'Maximo 80 caracteres.'),
  }),
  modules: z.object({
    agenda: z.boolean(),
    customFields: z.boolean(),
    documents: z.boolean(),
    inventory: z.boolean(),
    payments: z.boolean(),
    quotes: z.boolean(),
    reports: z.boolean(),
    sales: z.boolean(),
  }),
  security: z.object({
    captchaRequired: z.boolean(),
    passwordResetEnabled: z.boolean(),
    twoFactorRequired: z.boolean(),
  }),
  privacySettings: z.object({
    activePurposes: z
      .array(privacyPurposeSchema)
      .max(20, 'Maximo 20 finalidades.'),
    communicationChannels: z
      .array(privacyChannelSchema)
      .max(20, 'Maximo 20 canales.'),
    externalProviders: z
      .array(privacyProviderSchema)
      .max(20, 'Maximo 20 proveedores.'),
    policyLastUpdatedAt: optionalDateSchema,
    policyVersion: z.string().trim().max(40, 'Maximo 40 caracteres.'),
    privacyContactEmail: optionalEmailSchema,
    privacyContactName: z.string().trim().max(120, 'Maximo 120 caracteres.'),
    retentionSummary: z.string().trim().max(1000, 'Maximo 1000 caracteres.'),
    rightsRequestInstructions: z
      .string()
      .trim()
      .max(1000, 'Maximo 1000 caracteres.'),
  }),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

const currencyOptions = ['CLP', 'USD', 'EUR', 'ARS', 'BRL', 'COP', 'MXN', 'PEN'];

const timeZoneOptions = [
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/Bogota',
  'America/Lima',
  'America/Mexico_City',
  'America/New_York',
  'UTC',
];

export function SettingsPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const token = auth.session?.accessToken;
  const canEdit = auth.session?.user.role === 'ADMIN';
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const settingsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getBusinessSettings(token!),
    queryKey: ['business-settings', token],
  });

  const form = useForm<SettingsFormValues>({
    defaultValues: getSettingsFormDefaults(settingsQuery.data),
    resolver: zodResolver(settingsSchema),
  });
  const {
    control,
    formState,
    handleSubmit,
    register,
    reset,
    setValue,
    watch,
  } = form;
  useUnsavedChanges(formState.isDirty);

  const saveMutation = useMutation({
    mutationFn: (input: BusinessSettingsInput) =>
      updateBusinessSettings(token!, input),
    onSuccess: async (settings) => {
      setSuccessMessage('Configuracion guardada.');
      form.reset(getSettingsFormDefaults(settings));
      await queryClient.invalidateQueries({ queryKey: ['business-settings'] });
    },
  });

  const settings = settingsQuery.data;
  const primaryColor = watch('branding.primaryColor');
  const secondaryColor = watch('branding.secondaryColor');
  const purposeFields = useFieldArray({
    control,
    name: 'privacySettings.activePurposes',
  });
  const providerFields = useFieldArray({
    control,
    name: 'privacySettings.externalProviders',
  });
  const channelFields = useFieldArray({
    control,
    name: 'privacySettings.communicationChannels',
  });

  useRedirectOnUnauthorized(settingsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);

  useEffect(() => {
    if (settings) {
      reset(getSettingsFormDefaults(settings));
    }
  }, [reset, settings]);

  const summaryItems = useMemo(
    () => [
      {
        label: 'Negocio',
        value: settings?.businessName ?? 'Pendiente',
      },
      {
        label: 'Moneda',
        value: settings?.localization.currencyCode ?? 'Pendiente',
      },
      {
        label: 'Actualizado',
        value: settings ? formatDateTime(settings.updatedAt) : 'Pendiente',
      },
      {
        label: 'Privacidad',
        value:
          settings?.privacySettings.policyVersion ??
          settings?.privacySettings.policyLastUpdatedAt ??
          'Pendiente',
      },
    ],
    [settings],
  );

  function submit(values: SettingsFormValues) {
    if (!canEdit) {
      return;
    }

    setSuccessMessage(null);
    saveMutation.mutate(toSettingsInput(values));
  }

  return (
    <div className="settings-page">
      <section className="page-heading">
        <div>
          <p>Administracion</p>
          <h1>Configuracion</h1>
        </div>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => void settingsQuery.refetch()}
        >
          <RefreshCw size={17} aria-hidden="true" />
          Refrescar
        </button>
      </section>

      <section className="settings-summary" aria-label="Resumen">
        {summaryItems.map((item) => (
          <div className="settings-summary__item" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </section>

      <section className="resource-panel">
        {settingsQuery.isLoading ? (
          <LoadingState label="Cargando configuracion" />
        ) : settingsQuery.isError || !settings ? (
          <ErrorState
            error={settingsQuery.error}
            fallback="No se pudo cargar la configuracion del negocio."
          />
        ) : (
          <form
            className="settings-form"
            onSubmit={handleSubmit(submit)}
            noValidate
          >
            {!canEdit ? (
              <div className="permission-note" role="alert">
                <ShieldAlert size={18} aria-hidden="true" />
                <span>Se requiere rol ADMIN para guardar cambios.</span>
              </div>
            ) : null}

            {successMessage ? (
              <div className="success-note" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            ) : null}

            <SettingsSection
              icon={<SlidersHorizontal size={18} aria-hidden="true" />}
              title="Datos del negocio"
            >
              <div className="form-grid form-grid--two">
                <div className="field">
                  <label htmlFor="business-name">Nombre del negocio</label>
                  <input
                    id="business-name"
                    disabled={!canEdit}
                    {...register('businessName')}
                  />
                  {formState.errors.businessName ? (
                    <p className="field-error">
                      {formState.errors.businessName.message}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    disabled={!canEdit}
                    {...register('contact.email')}
                  />
                  {formState.errors.contact?.email ? (
                    <p className="field-error">
                      {formState.errors.contact.email.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="form-grid form-grid--two">
                <div className="field">
                  <label htmlFor="contact-phone">Telefono</label>
                  <input
                    id="contact-phone"
                    disabled={!canEdit}
                    {...register('contact.phone')}
                  />
                  {formState.errors.contact?.phone ? (
                    <p className="field-error">
                      {formState.errors.contact.phone.message}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="contact-address">Direccion</label>
                  <input
                    id="contact-address"
                    disabled={!canEdit}
                    {...register('contact.address')}
                  />
                  {formState.errors.contact?.address ? (
                    <p className="field-error">
                      {formState.errors.contact.address.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="form-grid form-grid--two">
                <div className="field">
                  <label htmlFor="currency-code">Moneda</label>
                  <select
                    id="currency-code"
                    disabled={!canEdit}
                    {...register('localization.currencyCode')}
                  >
                    {currencyOptions.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                  {formState.errors.localization?.currencyCode ? (
                    <p className="field-error">
                      {formState.errors.localization.currencyCode.message}
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label htmlFor="time-zone">Zona horaria</label>
                  <select
                    id="time-zone"
                    disabled={!canEdit}
                    {...register('localization.timeZone')}
                  >
                    {timeZoneOptions.map((timeZone) => (
                      <option key={timeZone} value={timeZone}>
                        {timeZone}
                      </option>
                    ))}
                  </select>
                  {formState.errors.localization?.timeZone ? (
                    <p className="field-error">
                      {formState.errors.localization.timeZone.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<Palette size={18} aria-hidden="true" />}
              title="Colores"
            >
              <div className="form-grid form-grid--two">
                <ColorField
                  disabled={!canEdit}
                  error={formState.errors.branding?.primaryColor?.message}
                  id="primary-color"
                  label="Color principal"
                  swatchValue={primaryColor}
                  onSwatchChange={(value) =>
                    setValue('branding.primaryColor', value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  registerField={register('branding.primaryColor')}
                />
                <ColorField
                  disabled={!canEdit}
                  error={formState.errors.branding?.secondaryColor?.message}
                  id="secondary-color"
                  label="Color secundario"
                  swatchValue={secondaryColor}
                  onSwatchChange={(value) =>
                    setValue('branding.secondaryColor', value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  registerField={register('branding.secondaryColor')}
                />
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<SlidersHorizontal size={18} aria-hidden="true" />}
              title="Labels"
            >
              <div className="form-grid form-grid--three">
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.tutor?.message}
                  id="label-tutor"
                  label="Tutor"
                  registration={register('labels.tutor')}
                />
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.pet?.message}
                  id="label-pet"
                  label="Mascota"
                  registration={register('labels.pet')}
                />
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.appointment?.message}
                  id="label-appointment"
                  label="Cita"
                  registration={register('labels.appointment')}
                />
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.service?.message}
                  id="label-service"
                  label="Servicio"
                  registration={register('labels.service')}
                />
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.clinicalRecord?.message}
                  id="label-clinical-record"
                  label="Ficha clinica"
                  registration={register('labels.clinicalRecord')}
                />
                <TextField
                  disabled={!canEdit}
                  error={formState.errors.labels?.reminder?.message}
                  id="label-reminder"
                  label="Recordatorio"
                  registration={register('labels.reminder')}
                />
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<ShieldCheck size={18} aria-hidden="true" />}
              title="Privacidad"
            >
              <div className="settings-legal-note">
                Texto sujeto a validacion legal
              </div>

              <div className="form-grid form-grid--two">
                <TextField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.privacyContactName
                      ?.message
                  }
                  id="privacy-contact-name"
                  label="Responsable de privacidad"
                  registration={register(
                    'privacySettings.privacyContactName',
                  )}
                />
                <TextField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.privacyContactEmail
                      ?.message
                  }
                  id="privacy-contact-email"
                  label="Email de privacidad"
                  registration={register(
                    'privacySettings.privacyContactEmail',
                  )}
                />
              </div>

              <div className="form-grid form-grid--two">
                <TextField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.policyVersion?.message
                  }
                  id="privacy-policy-version"
                  label="Version de politica"
                  registration={register('privacySettings.policyVersion')}
                />
                <TextField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.policyLastUpdatedAt
                      ?.message
                  }
                  id="privacy-policy-date"
                  label="Fecha de ultima actualizacion"
                  registration={register(
                    'privacySettings.policyLastUpdatedAt',
                  )}
                />
              </div>

              <PrivacyPurposeList
                canEdit={canEdit}
                errors={formState.errors}
                fields={purposeFields.fields}
                register={register}
                onAdd={() =>
                  purposeFields.append({
                    active: true,
                    description: '',
                    name: '',
                  })
                }
                onRemove={purposeFields.remove}
              />

              <PrivacyProviderList
                canEdit={canEdit}
                errors={formState.errors}
                fields={providerFields.fields}
                register={register}
                onAdd={() =>
                  providerFields.append({
                    active: true,
                    dataCategories: '',
                    name: '',
                    purpose: '',
                  })
                }
                onRemove={providerFields.remove}
              />

              <PrivacyChannelList
                canEdit={canEdit}
                errors={formState.errors}
                fields={channelFields.fields}
                register={register}
                onAdd={() =>
                  channelFields.append({
                    active: true,
                    name: '',
                    purpose: '',
                  })
                }
                onRemove={channelFields.remove}
              />

              <div className="form-grid form-grid--two">
                <TextareaField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.retentionSummary?.message
                  }
                  id="privacy-retention-summary"
                  label="Conservacion/retencion general"
                  registration={register('privacySettings.retentionSummary')}
                />
                <TextareaField
                  disabled={!canEdit}
                  error={
                    formState.errors.privacySettings?.rightsRequestInstructions
                      ?.message
                  }
                  id="privacy-rights-instructions"
                  label="Instrucciones para solicitudes"
                  registration={register(
                    'privacySettings.rightsRequestInstructions',
                  )}
                />
              </div>
            </SettingsSection>

            <SettingsSection
              icon={<SlidersHorizontal size={18} aria-hidden="true" />}
              title="Flags"
            >
              <div className="toggle-grid">
                <ToggleField
                  disabled={!canEdit}
                  label="Agenda"
                  registration={register('modules.agenda')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Inventario"
                  registration={register('modules.inventory')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Reportes"
                  registration={register('modules.reports')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Campos personalizados"
                  registration={register('modules.customFields')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Pagos"
                  registration={register('modules.payments')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Documentos"
                  registration={register('modules.documents')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Cotizaciones"
                  registration={register('modules.quotes')}
                />
                <ToggleField
                  disabled={!canEdit}
                  label="Ventas"
                  registration={register('modules.sales')}
                />
                <label className="toggle-field">
                  <input type="checkbox" disabled checked={false} readOnly />
                  <span aria-hidden="true" />
                  <strong>2FA - No disponible</strong>
                </label>
                <label className="toggle-field">
                  <input type="checkbox" disabled checked={false} readOnly />
                  <span aria-hidden="true" />
                  <strong>CAPTCHA - No disponible</strong>
                </label>
                <div className="field">
                  <strong>Recuperacion de clave</strong>
                  <span>No configurable desde esta pantalla</span>
                </div>
              </div>
            </SettingsSection>

            {(settings?.security.unsupportedConfiguredFeatures?.length ||
              settings?.security.twoFactorRequired ||
              settings?.security.captchaRequired) ? (
              <div className="form-alert" role="status">
                Hay preferencias antiguas de 2FA o CAPTCHA guardadas como activas,
                pero no ofrecen proteccion. {canEdit
                  ? 'Guarda la configuracion para dejarlas desactivadas.'
                  : 'Un administrador puede corregir estas preferencias.'}
              </div>
            ) : null}

            {saveMutation.error ? (
              <FormAlert
                error={saveMutation.error}
                fallback="No se pudo guardar la configuracion."
              />
            ) : null}

            <div className="settings-actions">
              <button
                className="button button--secondary"
                type="button"
                disabled={!canEdit || saveMutation.isPending}
                onClick={() => {
                  setSuccessMessage(null);
                  reset(getSettingsFormDefaults(settings));
                }}
              >
                Restaurar
              </button>
              <button
                className="button button--primary"
                type="submit"
                disabled={!canEdit || saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="spin" size={17} aria-hidden="true" />
                ) : (
                  <Save size={17} aria-hidden="true" />
                )}
                Guardar
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function SettingsSection({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <section className="settings-section">
      <div className="settings-section__header">
        {icon}
        <h2>{title}</h2>
      </div>
      <div className="settings-section__body">{children}</div>
    </section>
  );
}

function TextField({
  disabled,
  error,
  id,
  label,
  registration,
}: {
  disabled: boolean;
  error?: string;
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} disabled={disabled} {...registration} />
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function TextareaField({
  disabled,
  error,
  id,
  label,
  registration,
}: {
  disabled: boolean;
  error?: string;
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} disabled={disabled} rows={4} {...registration} />
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function ColorField({
  disabled,
  error,
  id,
  label,
  onSwatchChange,
  registerField,
  swatchValue,
}: {
  disabled: boolean;
  error?: string;
  id: string;
  label: string;
  onSwatchChange: (value: string) => void;
  registerField: UseFormRegisterReturn;
  swatchValue: string;
}) {
  const colorValue = /^#[0-9a-fA-F]{6}$/.test(swatchValue)
    ? swatchValue
    : '#0f766e';

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="color-field">
        <input
          aria-label={`${label} muestra`}
          className="color-field__swatch"
          disabled={disabled}
          type="color"
          value={colorValue}
          onChange={(event) => onSwatchChange(event.target.value)}
        />
        <input
          id={id}
          disabled={disabled}
          placeholder="#0f766e"
          {...registerField}
        />
      </div>
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function PrivacyPurposeList({
  canEdit,
  errors,
  fields,
  onAdd,
  onRemove,
  register,
}: {
  canEdit: boolean;
  errors: FieldErrors<SettingsFormValues>;
  fields: FieldArrayWithId<
    SettingsFormValues,
    'privacySettings.activePurposes'
  >[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  register: UseFormRegister<SettingsFormValues>;
}) {
  return (
    <PrivacyListShell
      addLabel="Agregar finalidad"
      canEdit={canEdit}
      emptyLabel="Sin finalidades declaradas."
      title="Finalidades activas"
      onAdd={onAdd}
    >
      {fields.map((field, index) => (
        <div className="privacy-list__item" key={field.id}>
          <ToggleField
            disabled={!canEdit}
            label="Activa"
            registration={register(
              `privacySettings.activePurposes.${index}.active`,
            )}
          />
          <TextField
            disabled={!canEdit}
            error={
              errors.privacySettings?.activePurposes?.[index]?.name?.message
            }
            id={`privacy-purpose-name-${field.id}`}
            label="Finalidad"
            registration={register(
              `privacySettings.activePurposes.${index}.name`,
            )}
          />
          <TextareaField
            disabled={!canEdit}
            error={
              errors.privacySettings?.activePurposes?.[index]?.description
                ?.message
            }
            id={`privacy-purpose-description-${field.id}`}
            label="Descripcion"
            registration={register(
              `privacySettings.activePurposes.${index}.description`,
            )}
          />
          <RemovePrivacyItemButton
            canEdit={canEdit}
            onRemove={() => onRemove(index)}
          />
        </div>
      ))}
    </PrivacyListShell>
  );
}

function PrivacyProviderList({
  canEdit,
  errors,
  fields,
  onAdd,
  onRemove,
  register,
}: {
  canEdit: boolean;
  errors: FieldErrors<SettingsFormValues>;
  fields: FieldArrayWithId<
    SettingsFormValues,
    'privacySettings.externalProviders'
  >[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  register: UseFormRegister<SettingsFormValues>;
}) {
  return (
    <PrivacyListShell
      addLabel="Agregar proveedor"
      canEdit={canEdit}
      emptyLabel="Sin proveedores externos declarados."
      title="Proveedores externos"
      onAdd={onAdd}
    >
      {fields.map((field, index) => (
        <div className="privacy-list__item" key={field.id}>
          <ToggleField
            disabled={!canEdit}
            label="Activo"
            registration={register(
              `privacySettings.externalProviders.${index}.active`,
            )}
          />
          <TextField
            disabled={!canEdit}
            error={
              errors.privacySettings?.externalProviders?.[index]?.name?.message
            }
            id={`privacy-provider-name-${field.id}`}
            label="Proveedor"
            registration={register(
              `privacySettings.externalProviders.${index}.name`,
            )}
          />
          <TextField
            disabled={!canEdit}
            error={
              errors.privacySettings?.externalProviders?.[index]?.purpose
                ?.message
            }
            id={`privacy-provider-purpose-${field.id}`}
            label="Finalidad"
            registration={register(
              `privacySettings.externalProviders.${index}.purpose`,
            )}
          />
          <TextareaField
            disabled={!canEdit}
            error={
              errors.privacySettings?.externalProviders?.[index]
                ?.dataCategories?.message
            }
            id={`privacy-provider-data-${field.id}`}
            label="Categorias de datos"
            registration={register(
              `privacySettings.externalProviders.${index}.dataCategories`,
            )}
          />
          <RemovePrivacyItemButton
            canEdit={canEdit}
            onRemove={() => onRemove(index)}
          />
        </div>
      ))}
    </PrivacyListShell>
  );
}

function PrivacyChannelList({
  canEdit,
  errors,
  fields,
  onAdd,
  onRemove,
  register,
}: {
  canEdit: boolean;
  errors: FieldErrors<SettingsFormValues>;
  fields: FieldArrayWithId<
    SettingsFormValues,
    'privacySettings.communicationChannels'
  >[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  register: UseFormRegister<SettingsFormValues>;
}) {
  return (
    <PrivacyListShell
      addLabel="Agregar canal"
      canEdit={canEdit}
      emptyLabel="Sin canales declarados."
      title="Canales de comunicacion"
      onAdd={onAdd}
    >
      {fields.map((field, index) => (
        <div className="privacy-list__item" key={field.id}>
          <ToggleField
            disabled={!canEdit}
            label="Activo"
            registration={register(
              `privacySettings.communicationChannels.${index}.active`,
            )}
          />
          <TextField
            disabled={!canEdit}
            error={
              errors.privacySettings?.communicationChannels?.[index]?.name
                ?.message
            }
            id={`privacy-channel-name-${field.id}`}
            label="Canal"
            registration={register(
              `privacySettings.communicationChannels.${index}.name`,
            )}
          />
          <TextareaField
            disabled={!canEdit}
            error={
              errors.privacySettings?.communicationChannels?.[index]?.purpose
                ?.message
            }
            id={`privacy-channel-purpose-${field.id}`}
            label="Finalidad"
            registration={register(
              `privacySettings.communicationChannels.${index}.purpose`,
            )}
          />
          <RemovePrivacyItemButton
            canEdit={canEdit}
            onRemove={() => onRemove(index)}
          />
        </div>
      ))}
    </PrivacyListShell>
  );
}

function PrivacyListShell({
  addLabel,
  canEdit,
  children,
  emptyLabel,
  onAdd,
  title,
}: {
  addLabel: string;
  canEdit: boolean;
  children: ReactNode;
  emptyLabel: string;
  onAdd: () => void;
  title: string;
}) {
  const hasChildren = Array.isArray(children)
    ? children.length > 0
    : Boolean(children);

  return (
    <div className="privacy-list">
      <div className="privacy-list__header">
        <h3>{title}</h3>
        <button
          className="button button--secondary"
          type="button"
          disabled={!canEdit}
          onClick={onAdd}
        >
          <Plus size={16} aria-hidden="true" />
          {addLabel}
        </button>
      </div>
      {hasChildren ? (
        <div className="privacy-list__items">{children}</div>
      ) : (
        <p className="privacy-list__empty">{emptyLabel}</p>
      )}
    </div>
  );
}

function RemovePrivacyItemButton({
  canEdit,
  onRemove,
}: {
  canEdit: boolean;
  onRemove: () => void;
}) {
  return (
    <button
      className="button button--ghost privacy-list__remove"
      type="button"
      disabled={!canEdit}
      onClick={onRemove}
    >
      <Trash2 size={16} aria-hidden="true" />
      Quitar
    </button>
  );
}

function ToggleField({
  disabled,
  label,
  registration,
}: {
  disabled: boolean;
  label: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <label className="toggle-field">
      <input type="checkbox" disabled={disabled} {...registration} />
      <span aria-hidden="true" />
      <strong>{label}</strong>
    </label>
  );
}

function getSettingsFormDefaults(
  settings?: BusinessSettings,
): SettingsFormValues {
  return {
    branding: {
      primaryColor: settings?.branding.primaryColor ?? '',
      secondaryColor: settings?.branding.secondaryColor ?? '',
    },
    businessName: settings?.businessName ?? '',
    contact: {
      address: settings?.contact.address ?? '',
      email: settings?.contact.email ?? '',
      phone: settings?.contact.phone ?? '',
    },
    labels: {
      appointment: settings?.labels.appointment ?? 'Cita',
      clinicalRecord: settings?.labels.clinicalRecord ?? 'Ficha clinica',
      pet: settings?.labels.pet ?? 'Mascota',
      reminder: settings?.labels.reminder ?? 'Recordatorio',
      service: settings?.labels.service ?? 'Servicio',
      tutor: settings?.labels.tutor ?? 'Tutor',
    },
    localization: {
      currencyCode: settings?.localization.currencyCode ?? 'CLP',
      timeZone: settings?.localization.timeZone ?? 'America/Santiago',
    },
    modules: {
      agenda: settings?.modules.agenda ?? true,
      customFields: settings?.modules.customFields ?? false,
      documents: settings?.modules.documents ?? false,
      inventory: settings?.modules.inventory ?? false,
      payments: settings?.modules.payments ?? false,
      quotes: settings?.modules.quotes ?? true,
      reports: settings?.modules.reports ?? false,
      sales: settings?.modules.sales ?? true,
    },
    security: {
      captchaRequired: false,
      passwordResetEnabled: settings?.security.passwordResetEnabled ?? true,
      twoFactorRequired: false,
    },
    privacySettings: {
      activePurposes:
        settings?.privacySettings.activePurposes.map((item) => ({
          active: item.active,
          description: item.description ?? '',
          name: item.name,
        })) ?? [],
      communicationChannels:
        settings?.privacySettings.communicationChannels.map((item) => ({
          active: item.active,
          name: item.name,
          purpose: item.purpose ?? '',
        })) ?? [],
      externalProviders:
        settings?.privacySettings.externalProviders.map((item) => ({
          active: item.active,
          dataCategories: item.dataCategories ?? '',
          name: item.name,
          purpose: item.purpose ?? '',
        })) ?? [],
      policyLastUpdatedAt:
        settings?.privacySettings.policyLastUpdatedAt ?? '',
      policyVersion: settings?.privacySettings.policyVersion ?? '',
      privacyContactEmail:
        settings?.privacySettings.privacyContactEmail ?? '',
      privacyContactName:
        settings?.privacySettings.privacyContactName ?? '',
      retentionSummary: settings?.privacySettings.retentionSummary ?? '',
      rightsRequestInstructions:
        settings?.privacySettings.rightsRequestInstructions ?? '',
    },
  };
}

function toSettingsInput(values: SettingsFormValues): BusinessSettingsInput {
  return {
    branding: {
      primaryColor: toNullableColor(values.branding.primaryColor),
      secondaryColor: toNullableColor(values.branding.secondaryColor),
    },
    businessName: values.businessName.trim(),
    contact: {
      address: toNullableString(values.contact.address),
      email: toNullableString(values.contact.email),
      phone: toNullableString(values.contact.phone),
    },
    labels: {
      appointment: values.labels.appointment.trim(),
      clinicalRecord: values.labels.clinicalRecord.trim(),
      pet: values.labels.pet.trim(),
      reminder: values.labels.reminder.trim(),
      service: values.labels.service.trim(),
      tutor: values.labels.tutor.trim(),
    },
    localization: {
      currencyCode: values.localization.currencyCode.trim().toUpperCase(),
      timeZone: values.localization.timeZone.trim(),
    },
    modules: values.modules,
    security: {
      twoFactorRequired: false,
      captchaRequired: false,
    },
    privacySettings: {
      activePurposes: values.privacySettings.activePurposes.map((item) => ({
        active: item.active,
        description: toNullableString(item.description),
        name: item.name.trim(),
      })),
      communicationChannels:
        values.privacySettings.communicationChannels.map((item) => ({
          active: item.active,
          name: item.name.trim(),
          purpose: toNullableString(item.purpose),
        })),
      externalProviders: values.privacySettings.externalProviders.map(
        (item) => ({
          active: item.active,
          dataCategories: toNullableString(item.dataCategories),
          name: item.name.trim(),
          purpose: toNullableString(item.purpose),
        }),
      ),
      policyLastUpdatedAt: toNullableString(
        values.privacySettings.policyLastUpdatedAt,
      ),
      policyVersion: toNullableString(values.privacySettings.policyVersion),
      privacyContactEmail: toNullableString(
        values.privacySettings.privacyContactEmail,
      ),
      privacyContactName: toNullableString(
        values.privacySettings.privacyContactName,
      ),
      retentionSummary: toNullableString(
        values.privacySettings.retentionSummary,
      ),
      rightsRequestInstructions: toNullableString(
        values.privacySettings.rightsRequestInstructions,
      ),
    },
  };
}

function toNullableColor(value: string) {
  const trimmedValue = value.trim().toLowerCase();
  return trimmedValue ? trimmedValue : null;
}
