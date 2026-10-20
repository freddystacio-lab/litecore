import {
  API_BASE_URL,
  ApiError,
  SESSION_EXPIRED_EVENT,
  apiFetch,
  type ApiSuccessResponse,
  type ApiErrorResponse,
} from './client';

export type UserRole = 'ADMIN' | 'STAFF';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lastLoginAt: string | null;
};

export type InternalUser = AuthUser & {
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserInput = {
  active?: boolean;
  email: string;
  name: string;
  role: UserRole;
  temporaryPassword: string;
};

export type UserUpdateInput = Partial<Pick<InternalUser, 'active' | 'name' | 'role'>>;

export type UserListFilter = {
  active?: boolean;
  role?: UserRole;
  search?: string;
};

export type NotificationCategory =
  | 'AGENDA'
  | 'REMINDERS'
  | 'INVENTORY'
  | 'SALES_PAYMENTS'
  | 'CASH_REGISTER'
  | 'DOCUMENTS'
  | 'SECURITY'
  | 'SYSTEM';

export type NotificationSeverity =
  | 'INFO'
  | 'ACTION_REQUIRED'
  | 'WARNING'
  | 'CRITICAL';

export type NotificationStatus = 'UNREAD' | 'READ' | 'DISMISSED';

export type PrivacyRequestType =
  | 'ACCESS'
  | 'RECTIFICATION'
  | 'ERASURE'
  | 'OPPOSITION'
  | 'PORTABILITY'
  | 'BLOCKING'
  | 'OTHER';

export type PrivacyRequestStatus =
  | 'RECEIVED'
  | 'IN_REVIEW'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export type PrivacyRequest = {
  id: string;
  type: PrivacyRequestType;
  status: PrivacyRequestStatus;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  subjectName: string;
  subjectEmail: string | null;
  subjectPhone: string | null;
  customerId: string | null;
  description: string | null;
  internalNotes: string | null;
  resolutionSummary: string | null;
  receivedAt: string;
  dueAt: string | null;
  resolvedAt: string | null;
  createdById: string;
  resolvedById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PrivacyRequestListFilter = {
  customerId?: string;
  search?: string;
  status?: PrivacyRequestStatus;
  type?: PrivacyRequestType;
};

export type CreatePrivacyRequestInput = {
  customerId?: string | null;
  description?: string | null;
  dueAt?: string | null;
  internalNotes?: string | null;
  receivedAt?: string | null;
  requesterEmail: string;
  requesterName: string;
  requesterPhone?: string | null;
  subjectEmail?: string | null;
  subjectName: string;
  subjectPhone?: string | null;
  type: PrivacyRequestType;
};

export type UpdatePrivacyRequestInput = {
  dueAt?: string | null;
  internalNotes?: string | null;
  resolutionSummary?: string | null;
  status?: PrivacyRequestStatus;
};

export type PrivacyRequestExportData = {
  context?: Record<string, unknown>;
  excluded: Array<{ reason: string; section: string }>;
  generatedAt: string;
  privacyRequest: Record<string, unknown>;
  sections: Record<string, unknown>;
  subject?: Record<string, unknown>;
  version: string;
};

export type PrivacyRequestExportDownload = {
  blob: Blob;
  filename: string;
};

export type TutorPrivacyStatus = 'ACTIVE' | 'BLOCKED' | 'ANONYMIZED';

export type NotificationResponse = {
  id: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  summary: string | null;
  status: NotificationStatus;
  recipientUserId: string | null;
  recipientRole: UserRole | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  sourceAction: string | null;
  dedupeKey: string | null;
  metadata: Record<string, unknown> | null;
  readAt: string | null;
  dismissedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NotificationListFilter = {
  category?: NotificationCategory;
  limit?: number;
  severity?: NotificationSeverity;
  status?: NotificationStatus;
};

export type RolePermissionKey =
  | 'attachments.manage'
  | 'bookings.delete'
  | 'bookings.read'
  | 'bookings.write'
  | 'cash.close'
  | 'cash.movement'
  | 'cash.open'
  | 'cash.read'
  | 'custom_fields.manage_definitions'
  | 'customers.delete'
  | 'customers.read'
  | 'customers.write'
  | 'documents.generate'
  | 'documents.read'
  | 'documents.templates.manage'
  | 'exports.personal_data'
  | 'inventory.adjust'
  | 'inventory.read'
  | 'payments.create'
  | 'payments.read'
  | 'payments.void'
  | 'products.manage'
  | 'products.read'
  | 'quotes.manage'
  | 'quotes.read'
  | 'reports.view'
  | 'sales.cancel'
  | 'sales.confirm'
  | 'sales.create'
  | 'sales.read'
  | 'services.delete'
  | 'services.read'
  | 'services.write'
  | 'settings.manage'
  | 'subject_records.delete'
  | 'subject_records.read'
  | 'subject_records.write'
  | 'subjects.delete'
  | 'subjects.read'
  | 'subjects.write'
  | 'users.manage'
  | 'users.read'
  | 'work_sessions.manage'
  | 'work_sessions.read';

export type PermissionPresentation = {
  key: RolePermissionKey;
  module: string;
  label: string;
  description?: string;
};

export type RoleSummary = {
  role: UserRole;
  label: string;
  description: string;
};

export type RolePermissionAssignment = {
  role: UserRole;
  permissions: RolePermissionKey[];
};

export type RolePermissionsMatrix = {
  roles: RoleSummary[];
  permissions: PermissionPresentation[];
  rolePermissions: RolePermissionAssignment[];
  note: string;
};

export type LoginResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type HealthCheck = {
  status: 'ok';
  database: {
    status: 'ok';
    name: string;
    user: string;
  };
  timestamp: string;
};

export type LiteCoreLabelKey =
  | 'booking'
  | 'customer'
  | 'product'
  | 'quote'
  | 'reminder'
  | 'sale'
  | 'service'
  | 'settings'
  | 'subject'
  | 'subjectRecord'
  | 'team'
  | 'workSession';

export type LiteCoreLabel = {
  plural: string;
  singular: string;
};

export type BusinessPrivacyPurpose = {
  active: boolean;
  description: string | null;
  name: string;
};

export type BusinessPrivacyProvider = {
  active: boolean;
  dataCategories: string | null;
  name: string;
  purpose: string | null;
};

export type BusinessPrivacyChannel = {
  active: boolean;
  name: string;
  purpose: string | null;
};

export type BusinessPrivacySettings = {
  activePurposes: BusinessPrivacyPurpose[];
  communicationChannels: BusinessPrivacyChannel[];
  externalProviders: BusinessPrivacyProvider[];
  policyLastUpdatedAt: string | null;
  policyVersion: string | null;
  privacyContactEmail: string | null;
  privacyContactName: string | null;
  retentionSummary: string | null;
  rightsRequestInstructions: string | null;
};

export type BusinessSettings = {
  id: string;
  presetId?: 'VET';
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
  resolvedLabels?: Record<LiteCoreLabelKey, LiteCoreLabel>;
  modules: {
    agenda: boolean;
    inventory: boolean;
    reports: boolean;
    customFields: boolean;
    payments: boolean;
    documents: boolean;
    quotes: boolean;
    sales: boolean;
  };
  security: {
    twoFactorRequired: boolean;
    captchaRequired: boolean;
    unsupportedConfiguredFeatures?: string[];
    passwordResetEnabled: boolean;
  };
  privacySettings: BusinessPrivacySettings;
  createdAt: string;
  updatedAt: string;
};

export type BusinessSettingsInput = {
  businessName?: string;
  contact?: {
    email?: string | null;
    phone?: string | null;
    address?: string | null;
  };
  localization?: {
    currencyCode?: string;
    timeZone?: string;
  };
  branding?: {
    primaryColor?: string | null;
    secondaryColor?: string | null;
  };
  labels?: {
    tutor?: string;
    pet?: string;
    appointment?: string;
    service?: string;
    clinicalRecord?: string;
    reminder?: string;
  };
  modules?: {
    agenda?: boolean;
    inventory?: boolean;
    reports?: boolean;
    customFields?: boolean;
    payments?: boolean;
    documents?: boolean;
    quotes?: boolean;
    sales?: boolean;
  };
  security?: {
    twoFactorRequired?: boolean;
    captchaRequired?: boolean;
    passwordResetEnabled?: boolean;
  };
  privacySettings?: Partial<BusinessPrivacySettings>;
};

export type Tutor = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  privacyStatus: TutorPrivacyStatus;
  privacyBlockedAt: string | null;
  privacyBlockedById: string | null;
  privacyAnonymizedAt: string | null;
  privacyAnonymizedById: string | null;
  privacyActionSourceRequestId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TutorInput = {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
};

export type Customer = Tutor;
export type CustomerInput = TutorInput;

export type PetSex = 'UNKNOWN' | 'FEMALE' | 'MALE';

export type AttachmentEntityType =
  | 'TUTOR'
  | 'CUSTOMER'
  | 'PET'
  | 'SUBJECT'
  | 'APPOINTMENT'
  | 'BOOKING'
  | 'SERVICE'
  | 'CLINICAL_RECORD'
  | 'SUBJECT_RECORD'
  | 'REMINDER'
  | 'DOCUMENT_TEMPLATE'
  | 'PRESCRIPTION'
  | 'CONSENT'
  | 'EXAM'
  | 'DOCUMENT'
  | 'WORK_SESSION';

export type AttachmentCategory =
  | 'PHOTO'
  | 'DOCUMENT'
  | 'PRESCRIPTION'
  | 'CONSENT'
  | 'EXAM'
  | 'OTHER';

export type Attachment = {
  id: string;
  entityType: AttachmentEntityType;
  entityId: string;
  category: AttachmentCategory;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isPrimary: boolean;
  fileUrl: string;
  createdAt: string;
};

export type Pet = {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: PetSex;
  birthDate: string | null;
  weightKg: number | null;
  notes: string | null;
  tutorId: string;
  primaryPhoto: Attachment | null;
  createdAt: string;
  updatedAt: string;
};

export type PetInput = {
  name: string;
  species: string;
  breed?: string | null;
  sex?: PetSex;
  birthDate?: string | null;
  weightKg?: number | null;
  notes?: string | null;
  tutorId: string;
};

export type Subject = Pet;
export type SubjectInput = Omit<PetInput, 'tutorId'> & {
  customerId: string;
  tutorId?: string;
};
export type SubjectLegacyInput = PetInput;

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type Appointment = {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
  status: AppointmentStatus;
  petId: string;
  serviceId: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentInput = {
  startAt: string;
  endAt: string;
  reason?: string | null;
  status?: AppointmentStatus;
  petId: string;
  serviceId?: string | null;
  createdById?: string | null;
};

export type AppointmentUpdateInput = Partial<AppointmentInput>;

export type AppointmentRangeInput = {
  from?: string;
  to?: string;
};

export type Booking = Appointment;
export type BookingInput = Omit<AppointmentInput, 'petId'> & {
  petId?: string;
  subjectId: string;
};
export type BookingLegacyInput = AppointmentInput;
export type BookingUpdateInput = Partial<Omit<AppointmentInput, 'petId'>> & {
  petId?: string;
  subjectId?: string;
};
export type BookingRangeInput = AppointmentRangeInput;

export type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ServiceInput = {
  name: string;
  description?: string | null;
  durationMinutes: number;
  priceCents?: number | null;
  active?: boolean;
};

export type ClinicalRecord = {
  id: string;
  title: string;
  notes: string;
  diagnosis: string | null;
  treatment: string | null;
  petId: string;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ClinicalRecordInput = {
  title: string;
  notes: string;
  diagnosis?: string | null;
  treatment?: string | null;
  petId: string;
  createdById?: string | null;
};

export type SubjectRecord = ClinicalRecord;
export type SubjectRecordInput = Omit<ClinicalRecordInput, 'petId'> & {
  petId?: string;
  subjectId: string;
};
export type SubjectRecordLegacyInput = ClinicalRecordInput;

export type ReminderStatus = 'PENDING' | 'DONE' | 'CANCELLED';

export type Reminder = {
  id: string;
  title: string;
  notes: string | null;
  dueAt: string;
  status: ReminderStatus;
  petId: string;
  appointmentId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReminderInput = {
  title: string;
  notes?: string | null;
  dueAt: string;
  status?: ReminderStatus;
  petId: string;
  appointmentId?: string | null;
};

export type CustomFieldEntityType =
  | 'TUTOR'
  | 'CUSTOMER'
  | 'PET'
  | 'SUBJECT'
  | 'APPOINTMENT'
  | 'BOOKING'
  | 'SERVICE'
  | 'CLINICAL_RECORD'
  | 'SUBJECT_RECORD'
  | 'REMINDER';

export type CustomFieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'BOOLEAN'
  | 'DATE'
  | 'SELECT';

export type CustomFieldDefinition = {
  id: string;
  entityType: CustomFieldEntityType;
  key: string;
  label: string;
  fieldType: CustomFieldType;
  required: boolean;
  active: boolean;
  options: string[] | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CustomFieldDefinitionInput = {
  entityType: CustomFieldEntityType;
  key: string;
  label: string;
  fieldType: CustomFieldType;
  required?: boolean;
  active?: boolean;
  options?: string[] | null;
  sortOrder?: number;
};

export type CustomFieldDefinitionUpdateInput =
  Partial<CustomFieldDefinitionInput>;

export type CustomFieldStoredValue = string | number | boolean;

export type CustomFieldValueItem = {
  definition: CustomFieldDefinition;
  valueId: string | null;
  value: CustomFieldStoredValue | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CustomFieldValuesResponse = {
  entityType: CustomFieldEntityType;
  entityId: string;
  values: CustomFieldValueItem[];
};

export type CustomFieldDefinitionsFilter = {
  active?: boolean;
  entityType?: CustomFieldEntityType;
};

export type CustomFieldValuesInput = {
  values: Record<string, CustomFieldStoredValue | null>;
};

export type ActivityLogEntityType =
  | 'TUTOR'
  | 'CUSTOMER'
  | 'PET'
  | 'SUBJECT'
  | 'APPOINTMENT'
  | 'BOOKING'
  | 'SERVICE'
  | 'CLINICAL_RECORD'
  | 'SUBJECT_RECORD'
  | 'REMINDER'
  | 'CUSTOM_FIELD'
  | 'PRESCRIPTION'
  | 'CONSENT'
  | 'EXAM'
  | 'DOCUMENT'
  | 'WORK_SESSION'
  | 'QUOTE'
  | 'SALE'
  | 'PRODUCT';

export type ActivityLog = {
  id: string;
  entityType: ActivityLogEntityType;
  entityId: string;
  actorUserId: string | null;
  actorUser: {
    id: string;
    name: string;
  } | null;
  action: string;
  title: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type DocumentTemplateType =
  | 'PRESCRIPTION'
  | 'CONSENT'
  | 'REPORT'
  | 'INSTRUCTIONS'
  | 'OTHER';

export type DocumentEntityType =
  | 'TUTOR'
  | 'CUSTOMER'
  | 'PET'
  | 'SUBJECT'
  | 'APPOINTMENT'
  | 'BOOKING'
  | 'SERVICE'
  | 'CLINICAL_RECORD'
  | 'SUBJECT_RECORD'
  | 'REMINDER'
  | 'WORK_SESSION'
  | 'QUOTE';

export type DocumentSectionKind = 'FIELD' | 'TEXT' | 'LIST';

export type DocumentTemplateDefinition = {
  version: 1;
  title: string;
  showBusinessHeader: boolean;
  sections: Array<{
    kind: DocumentSectionKind;
    label: string;
    variable: string;
  }>;
};

export type DocumentTemplate = {
  id: string;
  name: string;
  type: DocumentTemplateType;
  description: string | null;
  active: boolean;
  definition: DocumentTemplateDefinition;
  background: Attachment | null;
  createdBy: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type GeneratedDocument = {
  id: string;
  templateId: string | null;
  templateName: string | null;
  templateType: DocumentTemplateType;
  entityType: DocumentEntityType;
  entityId: string;
  relatedEntityType: DocumentEntityType | null;
  relatedEntityId: string | null;
  attachment: Attachment;
  downloadUrl: string;
  createdBy: {
    id: string;
    name: string;
  };
  createdAt: string;
};

export type GeneratePrescriptionInput = {
  templateId: string;
  entityType: 'PET' | 'SUBJECT';
  entityId: string;
  relatedEntityType?: 'CLINICAL_RECORD' | 'SUBJECT_RECORD';
  relatedEntityId?: string;
  issuedAt?: string;
  prescription: {
    items: Array<{
      name: string;
      dosage?: string | null;
      frequency?: string | null;
      duration?: string | null;
      instructions?: string | null;
    }>;
    observations?: string | null;
  };
};

export type WorkSessionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type WorkSessionCounts = {
  clinicalRecords: number;
  products: number;
  reminders: number;
  services: number;
};

export type WorkSessionSummary = {
  id: string;
  status: WorkSessionStatus;
  startedAt: string;
  closedAt: string | null;
  hasCancellationReason: boolean;
  appointmentId: string | null;
  clinicalRecordId: string | null;
  petId: string;
  tutorId: string;
  professionalId: string;
  petNameSnapshot: string;
  petSpeciesSnapshot: string;
  tutorNameSnapshot: string;
  tutorPhoneSnapshot: string;
  tutorEmailSnapshot: string | null;
  professionalNameSnapshot: string;
  createdAt: string;
  updatedAt: string;
  counts: WorkSessionCounts;
};

export type WorkSessionAppointment = {
  id: string;
  status: AppointmentStatus;
  startAt: string;
  endAt: string;
  serviceId: string | null;
};

export type WorkSessionPet = Pick<
  Pet,
  'birthDate' | 'breed' | 'id' | 'name' | 'sex' | 'species' | 'tutorId' | 'weightKg'
>;

export type WorkSessionTutor = Pick<
  Tutor,
  'email' | 'firstName' | 'id' | 'lastName' | 'phone'
>;

export type WorkSessionProfessional = {
  active: boolean;
  id: string;
  name: string;
  role: UserRole;
};

export type WorkSessionService = {
  id: string;
  serviceId: string;
  serviceNameSnapshot: string;
  serviceDescriptionSnapshot: string | null;
  unitPriceCentsSnapshot: number | null;
  quantity: string;
  createdAt: string;
};

export type WorkSessionProduct = {
  id: string;
  productId: string;
  inventoryMovementId: string | null;
  productNameSnapshot: string;
  productInternalCodeSnapshot: string | null;
  productBarcodeSnapshot: string | null;
  productUnitOfMeasureSnapshot: ProductUnitOfMeasure;
  unitPriceCentsSnapshot: number | null;
  quantity: string;
  createdById: string;
  lastCorrectedAt: string | null;
  lastCorrectedById: string | null;
  voidedAt: string | null;
  voidedById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WorkSessionDetail = WorkSessionSummary & {
  cancellationReason: string | null;
  cancelledById: string | null;
  cancelledByNameSnapshot: string | null;
  appointment: WorkSessionAppointment | null;
  pet: WorkSessionPet;
  tutor: WorkSessionTutor;
  professional: WorkSessionProfessional;
  products: WorkSessionProduct[];
  services: WorkSessionService[];
};

export type WorkSessionListFilter = {
  from?: string;
  petId?: string;
  professionalId?: string;
  status?: WorkSessionStatus;
  to?: string;
  tutorId?: string;
};

export type StartDirectWorkSessionInput = {
  petId: string;
  professionalId?: string;
};

export type StartFromAppointmentInput = {
  professionalId?: string;
};

export type AddWorkSessionServiceInput = {
  serviceId: string;
  quantity: number;
};

export type UpdateWorkSessionServiceInput = {
  quantity: number;
};

export type AddWorkSessionProductInput = {
  productId: string;
  quantity: number;
};

export type UpdateWorkSessionProductInput = {
  quantity: number;
};

export type CompleteWorkSessionInput = {
  clinicalRecordId?: string | null;
  notes?: string;
  diagnosis?: string | null;
  treatment?: string | null;
};

export type CancelWorkSessionInput = {
  cancellationReason: string;
};

export type QuoteStatus =
  | 'DRAFT'
  | 'SENT'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CONVERTED'
  | 'CANCELLED';

export type QuoteCreationMode = 'QUICK' | 'STANDARD';

export type QuoteItemType = 'SERVICE' | 'MANUAL' | 'PRODUCT';

export type QuoteItem = {
  id: string;
  itemType: QuoteItemType;
  serviceId: string | null;
  productId: string | null;
  description: string;
  productNameSnapshot: string | null;
  productInternalCodeSnapshot: string | null;
  productBarcodeSnapshot: string | null;
  productUnitOfMeasureSnapshot: ProductUnitOfMeasure | null;
  quantity: string;
  unitPriceCents: number;
  lineTotalCents: number;
  sortOrder: number;
  createdAt: string;
};

export type QuoteSummary = {
  id: string;
  number: string;
  status: QuoteStatus;
  creationMode: QuoteCreationMode;
  tutorId: string | null;
  petId: string | null;
  workSessionId: string | null;
  createdById: string;
  issuedAt: string;
  validUntil: string | null;
  sentAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  customerNameSnapshot: string | null;
  customerPhoneSnapshot: string | null;
  customerEmailSnapshot: string | null;
  subjectNameSnapshot: string | null;
  professionalNameSnapshot: string;
  currencyCode: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
};

export type QuoteDetail = QuoteSummary & {
  createdBy: {
    active: boolean;
    id: string;
    name: string;
    role: UserRole;
  };
  items: QuoteItem[];
  notes: string | null;
  terms: string | null;
};

export type QuoteItemInput =
  | {
      itemType: 'SERVICE';
      quantity: number;
      serviceId: string;
      sortOrder?: number;
    }
  | {
      itemType: 'PRODUCT';
      productId: string;
      quantity: number;
      sortOrder?: number;
    }
  | {
      description: string;
      itemType: 'MANUAL';
      quantity: number;
      sortOrder?: number;
      unitPriceCents: number;
    };

export type QuoteInput = {
  customerEmail?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  items?: QuoteItemInput[];
  notes?: string | null;
  petId?: string;
  subjectName?: string | null;
  terms?: string | null;
  tutorId?: string;
  validUntil?: string;
  workSessionId?: string;
};

export type QuoteListFilter = {
  petId?: string;
  search?: string;
  status?: QuoteStatus;
  tutorId?: string;
  workSessionId?: string;
};

export type SaleStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'VOIDED';

export type SaleSourceType = 'DIRECT' | 'QUOTE' | 'WORK_SESSION';

export type SaleItemType = 'SERVICE' | 'PRODUCT' | 'MANUAL';

export type SaleItemSourceType =
  | 'DIRECT'
  | 'QUOTE_ITEM'
  | 'WORK_SESSION_SERVICE'
  | 'WORK_SESSION_PRODUCT';

export type SaleItemStockHandling =
  | 'SALE_MOVES_STOCK'
  | 'ALREADY_MOVED'
  | 'NO_STOCK_CONTROL'
  | 'NOT_STOCK_ITEM';

export type PaymentMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'OTHER';

export type CashSessionStatus = 'OPEN' | 'CLOSED';

export type CashMovementType =
  | 'ADMIN_IN'
  | 'ADMIN_OUT'
  | 'PETTY_CASH_EXPENSE'
  | 'ADMIN_CORRECTION_IN'
  | 'ADMIN_CORRECTION_OUT';

export type SaleItem = {
  id: string;
  itemType: SaleItemType;
  sourceType: SaleItemSourceType;
  sourceId: string | null;
  serviceId: string | null;
  productId: string | null;
  quoteItemId: string | null;
  inventoryMovementId: string | null;
  stockHandling: SaleItemStockHandling;
  description: string;
  productNameSnapshot: string | null;
  productInternalCodeSnapshot: string | null;
  productBarcodeSnapshot: string | null;
  productUnitOfMeasureSnapshot: ProductUnitOfMeasure | null;
  quantity: string;
  unitPriceCents: number;
  lineTotalCents: number;
  sortOrder: number;
  createdAt: string;
};

export type SaleSummary = {
  id: string;
  number: string;
  status: SaleStatus;
  sourceType: SaleSourceType;
  sourceId: string | null;
  quoteId: string | null;
  workSessionId: string | null;
  tutorId: string | null;
  petId: string | null;
  createdById: string;
  confirmedById: string | null;
  cancelledById: string | null;
  voidedById: string | null;
  issuedAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  voidedAt: string | null;
  customerNameSnapshot: string | null;
  customerPhoneSnapshot: string | null;
  customerEmailSnapshot: string | null;
  subjectNameSnapshot: string | null;
  professionalNameSnapshot: string | null;
  currencyCode: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  itemCount: number;
  paidCents: number;
  balanceCents: number;
  paymentCount: number;
  hasVoidedPayments: boolean;
  hasCancellationReason: boolean;
  hasVoidReason: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SaleDetail = SaleSummary & {
  notes: string | null;
  cancellationReason: string | null;
  voidReason: string | null;
  items: SaleItem[];
};

export type SaleItemInput =
  | {
      itemType: 'SERVICE';
      quantity: number;
      serviceId: string;
      sortOrder?: number;
    }
  | {
      itemType: 'PRODUCT';
      productId: string;
      quantity: number;
      sortOrder?: number;
    }
  | {
      description: string;
      itemType: 'MANUAL';
      quantity: number;
      sortOrder?: number;
      unitPriceCents: number;
    };

export type SaleInput = {
  customerName?: string | null;
  customerPhone?: string | null;
  items: SaleItemInput[];
  notes?: string | null;
  petId?: string;
  status?: Extract<SaleStatus, 'DRAFT' | 'PENDING'>;
  subjectName?: string | null;
  tutorId?: string;
};

export type SaleListFilter = {
  petId?: string;
  search?: string;
  sourceType?: SaleSourceType;
  status?: SaleStatus;
  tutorId?: string;
};

export type Payment = {
  id: string;
  saleId: string;
  cashSessionId?: string | null;
  amountCents: number;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  receivedAt: string;
  receivedById: string;
  voidedAt: string | null;
  voidedById: string | null;
  voidReason: string | null;
  isVoided: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PaymentInput = {
  amountCents: number;
  method: PaymentMethod;
  receivedAt?: string;
  reference?: string | null;
  notes?: string | null;
};

export type CashMovement = {
  id: string;
  cashSessionId: string;
  type: CashMovementType;
  amountCents: number;
  reason: string;
  notes: string | null;
  occurredAt: string;
  createdById: string;
  voidedAt: string | null;
  voidedById: string | null;
  voidReason: string | null;
  isVoided: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CashSessionSummary = {
  id: string;
  status: CashSessionStatus;
  openingFloatCents: number;
  openedAt: string;
  openedById: string;
  closedAt: string | null;
  closedById: string | null;
  expectedCashCents: number | null;
  countedCashCents: number | null;
  differenceCents: number | null;
  hasOpeningNote: boolean;
  hasClosingNote: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CashSessionDetail = CashSessionSummary & {
  openingNote: string | null;
  closingNote: string | null;
  movements: CashMovement[];
};

export type CashSessionPaymentSummary = {
  id: string;
  saleId: string;
  saleNumber: string;
  method: PaymentMethod;
  amountCents: number;
  receivedAt: string;
  receivedById: string;
  isVoided: boolean;
};

export type CashSessionMethodTotal = {
  method: PaymentMethod;
  activeAmountCents: number;
  activeCount: number;
  voidedAmountCents: number;
  voidedCount: number;
};

export type CashSessionMovementTotals = {
  activeInCents: number;
  activeOutCents: number;
  netActiveCents: number;
  voidedInCents: number;
  voidedOutCents: number;
};

export type CashSessionReport = CashSessionDetail & {
  cashPaymentsCents: number;
  movementInCents: number;
  movementOutCents: number;
  currentExpectedCashCents: number;
  paymentMethodTotals: CashSessionMethodTotal[];
  movementTotals: CashSessionMovementTotals;
  payments: CashSessionPaymentSummary[];
};

export type OpenCashSessionInput = {
  openingFloatCents: number;
  openingNote?: string | null;
};

export type CloseCashSessionInput = {
  countedCashCents: number;
  closingNote?: string | null;
};

export type CreateCashMovementInput = {
  type: CashMovementType;
  amountCents: number;
  reason: string;
  notes?: string | null;
};

export type ProductUnitOfMeasure =
  | 'UNIT'
  | 'BOX'
  | 'ML'
  | 'L'
  | 'G'
  | 'KG'
  | 'DOSE'
  | 'PACKAGE'
  | 'OTHER';

export type InventoryMovementType =
  | 'STOCK_IN'
  | 'ADJUSTMENT'
  | 'WORK_SESSION_USE'
  | 'WORK_SESSION_USE_VOID'
  | 'SALE_OUT'
  | 'SALE_VOID'
  | 'RETURN_IN';

export type InventoryMovementReason =
  | 'PURCHASE'
  | 'INITIAL_STOCK'
  | 'PHYSICAL_COUNT'
  | 'LOSS'
  | 'DAMAGE'
  | 'EXPIRATION'
  | 'RETURN'
  | 'REGISTRATION_ERROR'
  | 'ADMIN_CORRECTION'
  | 'OTHER';

export type ProductCategory = {
  active: boolean;
  createdAt: string;
  id: string;
  name: string;
  updatedAt: string;
};

export type Supplier = {
  active: boolean;
  contactName: string | null;
  createdAt: string;
  email: string | null;
  id: string;
  name: string;
  notes: string | null;
  phone: string | null;
  updatedAt: string;
};

export type Product = {
  active: boolean;
  barcode: string | null;
  brand: string | null;
  category: ProductCategory | null;
  categoryId: string | null;
  controlsStock: boolean;
  createdAt: string;
  currentStock: string;
  description: string | null;
  id: string;
  internalCode: string | null;
  minimumStock: string;
  name: string;
  salePriceCents: number;
  supplier: Supplier | null;
  supplierId: string | null;
  unitCostCents: number | null;
  unitOfMeasure: ProductUnitOfMeasure;
  updatedAt: string;
};

export type ProductInput = {
  active?: boolean;
  barcode?: string | null;
  brand?: string | null;
  categoryId?: string;
  controlsStock?: boolean;
  description?: string | null;
  internalCode?: string | null;
  minimumStock?: number | null;
  name: string;
  salePriceCents: number;
  supplierId?: string;
  unitCostCents?: number | null;
  unitOfMeasure?: ProductUnitOfMeasure;
};

export type ProductListFilter = {
  active?: boolean;
  categoryId?: string;
  search?: string;
  supplierId?: string;
};

export type ProductCategoryInput = {
  active?: boolean;
  name: string;
};

export type SupplierInput = {
  active?: boolean;
  contactName?: string | null;
  email?: string | null;
  name: string;
  notes?: string | null;
  phone?: string | null;
};

export type CatalogListFilter = {
  active?: boolean;
  search?: string;
};

export type InventoryMovement = {
  createdAt: string;
  createdById: string;
  documentNumber: string | null;
  id: string;
  notes: string | null;
  occurredAt: string;
  productId: string;
  quantityDelta: string;
  reason: InventoryMovementReason;
  sourceId: string | null;
  sourceType: string | null;
  stockAfter: string;
  stockBefore: string;
  supplierId: string | null;
  type: InventoryMovementType;
  unitCostCents: number | null;
};

export type InventoryOperationResponse = {
  movement: InventoryMovement;
  product: Product;
};

export type InventorySummaryProduct = Pick<
  Product,
  | 'barcode'
  | 'brand'
  | 'currentStock'
  | 'id'
  | 'internalCode'
  | 'minimumStock'
  | 'name'
  | 'unitOfMeasure'
>;

export type InventorySummaryMovement = InventoryMovement & {
  product: {
    id: string;
    name: string;
    unitOfMeasure: ProductUnitOfMeasure;
  };
};

export type InventoryAdjustmentHotspot = {
  adjustmentCount: number;
  latestAdjustmentAt: string;
  productId: string;
  productName: string;
};

export type InventorySummary = {
  lowStockCount: number;
  lowStockProducts: InventorySummaryProduct[];
  mostAdjustedProducts: InventoryAdjustmentHotspot[];
  negativeStockCount: number;
  negativeStockProducts: InventorySummaryProduct[];
  outOfStockCount: number;
  outOfStockProducts: InventorySummaryProduct[];
  recentMovements: InventorySummaryMovement[];
  recentWindowFrom: string;
};

export type DashboardRange = {
  endExclusive: boolean;
  from: string;
  startInclusive: boolean;
  timeZone: string;
  to: string;
};

export type DashboardCashStatus = CashSessionStatus | 'NONE';

export type DashboardCashSession = {
  expectedCashCents: number | null;
  id: string;
  openedAt: string;
  openedById: string;
  status: CashSessionStatus;
};

export type DashboardLastClosedCashSession = {
  closedAt: string | null;
  differenceCents: number | null;
  id: string;
  openedAt: string;
  status: CashSessionStatus;
};

export type DashboardCash = {
  lastClosedSession: DashboardLastClosedCashSession | null;
  openSession: DashboardCashSession | null;
  status: DashboardCashStatus;
};

export type DashboardSales = {
  confirmedCount: number;
  confirmedTotalCents: number;
  pendingBalanceCents: number;
  pendingCount: number;
};

export type DashboardPaymentMethodTotal = {
  activeAmountCents: number;
  activeCount: number;
  method: PaymentMethod;
};

export type DashboardPayments = {
  activeCount: number;
  activeTotalCents: number;
  byMethod: DashboardPaymentMethodTotal[];
  voidedCount: number;
  voidedTotalCents: number;
};

export type DashboardInventoryProduct = Pick<
  Product,
  'currentStock' | 'id' | 'internalCode' | 'minimumStock' | 'name' | 'unitOfMeasure'
>;

export type DashboardInventoryAdjustment = {
  id: string;
  occurredAt: string;
  productId: string;
  productName: string;
  quantityDelta: string;
};

export type DashboardInventory = {
  lowStockCount: number;
  lowStockProducts: DashboardInventoryProduct[];
  negativeStockCount: number;
  negativeStockProducts: DashboardInventoryProduct[];
  outOfStockCount: number;
  outOfStockProducts: DashboardInventoryProduct[];
  recentAdjustments: DashboardInventoryAdjustment[];
};

export type DashboardAppointmentStatusCount = {
  count: number;
  status: AppointmentStatus;
};

export type DashboardWorkSessionStatusCount = {
  count: number;
  status: WorkSessionStatus;
};

export type DashboardOperations = {
  appointmentsByStatus: DashboardAppointmentStatusCount[];
  closedWorkSessionsByStatus: DashboardWorkSessionStatusCount[];
  inProgressWorkSessions: number;
};

export type DashboardNotificationSeverityCount = {
  count: number;
  severity: NotificationSeverity;
};

export type DashboardNotificationCategoryCount = {
  category: NotificationCategory;
  count: number;
};

export type DashboardNotifications = {
  unreadActionableBySeverity: DashboardNotificationSeverityCount[];
  unreadByCategory: DashboardNotificationCategoryCount[];
  unreadCount: number;
};

export type DashboardResponse = {
  businessDate: string;
  cash: DashboardCash;
  generatedAt: string;
  inventory: DashboardInventory;
  notifications: DashboardNotifications;
  operations: DashboardOperations;
  payments: DashboardPayments;
  range: DashboardRange;
  sales: DashboardSales;
};

export type StockInInput = {
  documentNumber?: string | null;
  notes?: string | null;
  occurredAt?: string;
  productId: string;
  quantity: number;
  reason: InventoryMovementReason;
  supplierId?: string;
  unitCostCents?: number | null;
};

export type AdjustStockInput = Omit<StockInInput, 'quantity'> & {
  physicalStock: number;
};

export function login(input: LoginInput) {
  return apiFetch<LoginResponse>('/auth/login', {
    body: input,
    method: 'POST',
  });
}

export function logout(token: string) {
  return apiFetch<{ message: string }>('/auth/logout', {
    method: 'POST',
    token,
  });
}

export function getHealth() {
  return apiFetch<HealthCheck>('/health');
}

export function getBusinessSettings(token: string) {
  return apiFetch<BusinessSettings>('/business-settings', {
    token,
  });
}

export function updateBusinessSettings(
  token: string,
  input: BusinessSettingsInput,
) {
  return apiFetch<BusinessSettings>('/business-settings', {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function listNotifications(
  token: string,
  filter?: NotificationListFilter,
) {
  return apiFetch<NotificationResponse[]>(buildNotificationsPath(filter), {
    token,
  });
}

export function getNotification(token: string, id: string) {
  return apiFetch<NotificationResponse>(
    `/notifications/${encodeURIComponent(id)}`,
    {
      token,
    },
  );
}

export function markNotificationRead(token: string, id: string) {
  return apiFetch<NotificationResponse>(
    `/notifications/${encodeURIComponent(id)}/read`,
    {
      method: 'PATCH',
      token,
    },
  );
}

export function dismissNotification(token: string, id: string) {
  return apiFetch<NotificationResponse>(
    `/notifications/${encodeURIComponent(id)}/dismiss`,
    {
      method: 'PATCH',
      token,
    },
  );
}

export function listPrivacyRequests(
  token: string,
  filter?: PrivacyRequestListFilter,
) {
  return apiFetch<PrivacyRequest[]>(buildPrivacyRequestsPath(filter), {
    token,
  });
}

export function getPrivacyRequest(token: string, id: string) {
  return apiFetch<PrivacyRequest>(
    `/privacy-requests/${encodeURIComponent(id)}`,
    {
      token,
    },
  );
}

export function createPrivacyRequest(
  token: string,
  input: CreatePrivacyRequestInput,
) {
  return apiFetch<PrivacyRequest>('/privacy-requests', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updatePrivacyRequest(
  token: string,
  id: string,
  input: UpdatePrivacyRequestInput,
) {
  return apiFetch<PrivacyRequest>(`/privacy-requests/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function blockPrivacyRequestCustomer(token: string, id: string) {
  return apiFetch<PrivacyRequest>(
    `/privacy-requests/${encodeURIComponent(id)}/block-customer`,
    {
      method: 'POST',
      token,
    },
  );
}

export function anonymizePrivacyRequestCustomer(token: string, id: string) {
  return apiFetch<PrivacyRequest>(
    `/privacy-requests/${encodeURIComponent(id)}/anonymize-customer`,
    {
      method: 'POST',
      token,
    },
  );
}

export async function exportPrivacyRequestData(
  token: string,
  id: string,
): Promise<PrivacyRequestExportDownload> {
  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/privacy-requests/${encodeURIComponent(id)}/export`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
  } catch {
    throw new ApiError(0, {
      code: 'API_UNAVAILABLE',
      message: 'No fue posible conectar con la API.',
    });
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<PrivacyRequestExportData>
    | ApiErrorResponse
    | PrivacyRequestExportData
    | null;

  if (!response.ok || isApiErrorResponse(payload) || !payload) {
    if (response.status === 401) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    const errorPayload = isApiErrorResponse(payload)
      ? payload.error
      : {
          code: response.statusText || 'REQUEST_FAILED',
          message: 'The privacy request export failed.',
        };

    throw new ApiError(
      response.status,
      errorPayload,
      isApiErrorResponse(payload) ? payload.meta : undefined,
    );
  }

  const exportData = isApiSuccessResponse(payload) ? payload.data : payload;
  const filename =
    getFilenameFromContentDisposition(
      response.headers.get('content-disposition'),
    ) ?? `privacy-request-${id}-export.json`;

  return {
    blob: new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json;charset=utf-8',
    }),
    filename,
  };
}

export function listUsers(token: string, filter?: UserListFilter) {
  return apiFetch<InternalUser[]>(buildUsersPath('/users', filter), {
    token,
  });
}

export function getRolePermissions(token: string) {
  return apiFetch<RolePermissionsMatrix>('/users/role-permissions', {
    token,
  });
}

export function listProfessionals(token: string) {
  return apiFetch<InternalUser[]>('/users/professionals', {
    token,
  });
}

export function createUser(token: string, input: UserInput) {
  return apiFetch<InternalUser>('/users', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateUser(
  token: string,
  id: string,
  input: UserUpdateInput,
) {
  return apiFetch<InternalUser>(`/users/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function listCustomers(token: string, search?: string) {
  return apiFetch<Customer[]>(buildSearchPath('/customers', search), {
    token,
  });
}

export function createCustomer(token: string, input: CustomerInput) {
  return apiFetch<Customer>('/customers', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateCustomer(
  token: string,
  id: string,
  input: CustomerInput,
) {
  return apiFetch<Customer>(`/customers/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteCustomer(token: string, id: string) {
  return apiFetch<Customer>(`/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function listTutors(token: string, search?: string) {
  return apiFetch<Tutor[]>(buildSearchPath('/tutors', search), {
    token,
  });
}

export function createTutor(token: string, input: TutorInput) {
  return apiFetch<Tutor>('/tutors', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateTutor(token: string, id: string, input: TutorInput) {
  return apiFetch<Tutor>(`/tutors/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteTutor(token: string, id: string) {
  return apiFetch<Tutor>(`/tutors/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listSubjects(token: string, search?: string) {
  return apiFetch<Subject[]>(buildSearchPath('/subjects', search), {
    token,
  });
}

export function createSubject(
  token: string,
  input: SubjectInput | SubjectLegacyInput,
) {
  return apiFetch<Subject>('/subjects', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateSubject(
  token: string,
  id: string,
  input: SubjectInput | SubjectLegacyInput,
) {
  return apiFetch<Subject>(`/subjects/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteSubject(token: string, id: string) {
  return apiFetch<Subject>(`/subjects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function listPets(token: string, search?: string) {
  return apiFetch<Pet[]>(buildSearchPath('/pets', search), {
    token,
  });
}

export function createPet(token: string, input: PetInput) {
  return apiFetch<Pet>('/pets', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updatePet(token: string, id: string, input: PetInput) {
  return apiFetch<Pet>(`/pets/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deletePet(token: string, id: string) {
  return apiFetch<Pet>(`/pets/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listAttachments(
  token: string,
  entityType: AttachmentEntityType,
  entityId: string,
  category?: AttachmentCategory,
) {
  return apiFetch<Attachment[]>(
    buildAttachmentsPath(entityType, entityId, category),
    {
      token,
    },
  );
}

export function uploadAttachment(
  token: string,
  entityType: AttachmentEntityType,
  entityId: string,
  category: AttachmentCategory,
  file: File,
) {
  const body = new FormData();
  body.append('category', category);
  body.append('file', file);

  return apiFetch<Attachment>(
    `/attachments/entity/${entityType}/${encodeURIComponent(entityId)}`,
    {
      body,
      method: 'POST',
      token,
    },
  );
}

export function uploadPetPrimaryPhoto(token: string, petId: string, file: File) {
  const body = new FormData();
  body.append('file', file);

  return apiFetch<Attachment>(
    `/attachments/pets/${encodeURIComponent(petId)}/main-photo`,
    {
      body,
      method: 'POST',
      token,
    },
  );
}

export function markAttachmentPrimary(token: string, id: string) {
  return apiFetch<Attachment>(`/attachments/${id}/primary`, {
    method: 'PATCH',
    token,
  });
}

export function deleteAttachment(token: string, id: string) {
  return apiFetch<Attachment>(`/attachments/${id}`, {
    method: 'DELETE',
    token,
  });
}

export async function getAttachmentFileBlob(token: string, id: string) {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/attachments/${id}/file`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiError(0, {
      code: 'API_UNAVAILABLE',
      message: 'No fue posible conectar con la API.',
    });
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    const payload = (await response.json().catch(() => null)) as
      | ApiErrorResponse
      | null;
    const errorPayload =
      payload?.success === false
        ? payload.error
        : {
            code: response.statusText || 'REQUEST_FAILED',
            message: 'The attachment file request failed.',
          };

    throw new ApiError(
      response.status,
      errorPayload,
      payload?.success === false ? payload.meta : undefined,
    );
  }

  return response.blob();
}

export function listBookings(token: string, range?: BookingRangeInput) {
  return apiFetch<Booking[]>(buildAppointmentPath(range, '/bookings'), {
    token,
  });
}

export function createBooking(
  token: string,
  input: BookingInput | BookingLegacyInput,
) {
  return apiFetch<Booking>('/bookings', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateBooking(
  token: string,
  id: string,
  input: BookingUpdateInput,
) {
  return apiFetch<Booking>(`/bookings/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteBooking(token: string, id: string) {
  return apiFetch<Booking>(`/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function listAppointments(token: string, range?: AppointmentRangeInput) {
  return apiFetch<Appointment[]>(buildAppointmentPath(range), {
    token,
  });
}

export function createAppointment(token: string, input: AppointmentInput) {
  return apiFetch<Appointment>('/appointments', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateAppointment(
  token: string,
  id: string,
  input: AppointmentUpdateInput,
) {
  return apiFetch<Appointment>(`/appointments/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteAppointment(token: string, id: string) {
  return apiFetch<Appointment>(`/appointments/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listServices(token: string) {
  return apiFetch<Service[]>('/services', {
    token,
  });
}

export function createService(token: string, input: ServiceInput) {
  return apiFetch<Service>('/services', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateService(token: string, id: string, input: ServiceInput) {
  return apiFetch<Service>(`/services/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteService(token: string, id: string) {
  return apiFetch<Service>(`/services/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listSubjectRecords(token: string) {
  return apiFetch<SubjectRecord[]>('/subject-records', {
    token,
  });
}

export function createSubjectRecord(
  token: string,
  input: SubjectRecordInput | SubjectRecordLegacyInput,
) {
  return apiFetch<SubjectRecord>('/subject-records', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateSubjectRecord(
  token: string,
  id: string,
  input: SubjectRecordInput | SubjectRecordLegacyInput,
) {
  return apiFetch<SubjectRecord>(`/subject-records/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteSubjectRecord(token: string, id: string) {
  return apiFetch<SubjectRecord>(`/subject-records/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function listClinicalRecords(token: string) {
  return apiFetch<ClinicalRecord[]>('/clinical-records', {
    token,
  });
}

export function createClinicalRecord(
  token: string,
  input: ClinicalRecordInput,
) {
  return apiFetch<ClinicalRecord>('/clinical-records', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateClinicalRecord(
  token: string,
  id: string,
  input: ClinicalRecordInput,
) {
  return apiFetch<ClinicalRecord>(`/clinical-records/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteClinicalRecord(token: string, id: string) {
  return apiFetch<ClinicalRecord>(`/clinical-records/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listReminders(token: string) {
  return apiFetch<Reminder[]>('/reminders', {
    token,
  });
}

export function createReminder(token: string, input: ReminderInput) {
  return apiFetch<Reminder>('/reminders', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateReminder(token: string, id: string, input: ReminderInput) {
  return apiFetch<Reminder>(`/reminders/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteReminder(token: string, id: string) {
  return apiFetch<Reminder>(`/reminders/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function listCustomFieldDefinitions(
  token: string,
  filter?: CustomFieldDefinitionsFilter,
) {
  return apiFetch<CustomFieldDefinition[]>(
    buildCustomFieldDefinitionsPath(filter),
    {
      token,
    },
  );
}

export function createCustomFieldDefinition(
  token: string,
  input: CustomFieldDefinitionInput,
) {
  return apiFetch<CustomFieldDefinition>('/custom-fields/definitions', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateCustomFieldDefinition(
  token: string,
  id: string,
  input: CustomFieldDefinitionUpdateInput,
) {
  return apiFetch<CustomFieldDefinition>(`/custom-fields/definitions/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deleteCustomFieldDefinition(token: string, id: string) {
  return apiFetch<CustomFieldDefinition>(`/custom-fields/definitions/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function getCustomFieldValues(
  token: string,
  entityType: CustomFieldEntityType,
  entityId: string,
) {
  return apiFetch<CustomFieldValuesResponse>(
    `/custom-fields/values/${entityType}/${encodeURIComponent(entityId)}`,
    {
      token,
    },
  );
}

export function setCustomFieldValues(
  token: string,
  entityType: CustomFieldEntityType,
  entityId: string,
  input: CustomFieldValuesInput,
) {
  return apiFetch<CustomFieldValuesResponse>(
    `/custom-fields/values/${entityType}/${encodeURIComponent(entityId)}`,
    {
      body: input,
      method: 'PUT',
      token,
    },
  );
}

export function listActivity(
  token: string,
  entityType: ActivityLogEntityType,
  entityId: string,
) {
  return apiFetch<ActivityLog[]>(
    `/activity/${entityType}/${encodeURIComponent(entityId)}`,
    {
      token,
    },
  );
}

export function listWorkSessions(
  token: string,
  filter?: WorkSessionListFilter,
) {
  return apiFetch<WorkSessionSummary[]>(buildWorkSessionsPath(filter), {
    token,
  });
}

export function getWorkSession(token: string, id: string) {
  return apiFetch<WorkSessionDetail>(
    `/work-sessions/${encodeURIComponent(id)}`,
    {
      token,
    },
  );
}

export function startDirectWorkSession(
  token: string,
  input: StartDirectWorkSessionInput,
) {
  return apiFetch<WorkSessionDetail>('/work-sessions/direct', {
    body: input,
    method: 'POST',
    token,
  });
}

export function startWorkSessionFromAppointment(
  token: string,
  appointmentId: string,
  input: StartFromAppointmentInput = {},
) {
  return apiFetch<WorkSessionDetail>(
    `/work-sessions/from-appointment/${encodeURIComponent(appointmentId)}`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function addWorkSessionService(
  token: string,
  workSessionId: string,
  input: AddWorkSessionServiceInput,
) {
  return apiFetch<WorkSessionService>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/services`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function updateWorkSessionService(
  token: string,
  workSessionId: string,
  serviceId: string,
  input: UpdateWorkSessionServiceInput,
) {
  return apiFetch<WorkSessionService>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/services/${encodeURIComponent(serviceId)}`,
    {
      body: input,
      method: 'PATCH',
      token,
    },
  );
}

export function removeWorkSessionService(
  token: string,
  workSessionId: string,
  serviceId: string,
) {
  return apiFetch<WorkSessionService>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/services/${encodeURIComponent(serviceId)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function listWorkSessionProducts(token: string, workSessionId: string) {
  return apiFetch<WorkSessionProduct[]>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/products`,
    {
      token,
    },
  );
}

export function addWorkSessionProduct(
  token: string,
  workSessionId: string,
  input: AddWorkSessionProductInput,
) {
  return apiFetch<WorkSessionProduct>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/products`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function updateWorkSessionProduct(
  token: string,
  workSessionId: string,
  workSessionProductId: string,
  input: UpdateWorkSessionProductInput,
) {
  return apiFetch<WorkSessionProduct>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/products/${encodeURIComponent(workSessionProductId)}`,
    {
      body: input,
      method: 'PATCH',
      token,
    },
  );
}

export function voidWorkSessionProduct(
  token: string,
  workSessionId: string,
  workSessionProductId: string,
) {
  return apiFetch<WorkSessionProduct>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/products/${encodeURIComponent(workSessionProductId)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function completeWorkSession(
  token: string,
  workSessionId: string,
  input: CompleteWorkSessionInput,
) {
  return apiFetch<WorkSessionDetail>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/complete`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function cancelWorkSession(
  token: string,
  workSessionId: string,
  input: CancelWorkSessionInput,
) {
  return apiFetch<WorkSessionDetail>(
    `/work-sessions/${encodeURIComponent(workSessionId)}/cancel`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function listQuotes(token: string, filter?: QuoteListFilter) {
  return apiFetch<QuoteSummary[]>(buildQuotesPath(filter), {
    token,
  });
}

export function listSales(token: string, filter?: SaleListFilter) {
  return apiFetch<SaleSummary[]>(buildSalesPath(filter), {
    token,
  });
}

export function listProducts(token: string, filter?: ProductListFilter) {
  return apiFetch<Product[]>(buildProductsPath(filter), {
    token,
  });
}

export function getProduct(token: string, id: string) {
  return apiFetch<Product>(`/products/${encodeURIComponent(id)}`, {
    token,
  });
}

export function createProduct(token: string, input: ProductInput) {
  return apiFetch<Product>('/products', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateProduct(
  token: string,
  id: string,
  input: Partial<ProductInput>,
) {
  return apiFetch<Product>(`/products/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deactivateProduct(token: string, id: string) {
  return apiFetch<Product>(`/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function listProductCategories(
  token: string,
  filter?: CatalogListFilter,
) {
  return apiFetch<ProductCategory[]>(buildCatalogPath('/products/categories', filter), {
    token,
  });
}

export function createProductCategory(
  token: string,
  input: ProductCategoryInput,
) {
  return apiFetch<ProductCategory>('/products/categories', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateProductCategory(
  token: string,
  id: string,
  input: Partial<ProductCategoryInput>,
) {
  return apiFetch<ProductCategory>(
    `/products/categories/${encodeURIComponent(id)}`,
    {
      body: input,
      method: 'PATCH',
      token,
    },
  );
}

export function deactivateProductCategory(token: string, id: string) {
  return apiFetch<ProductCategory>(
    `/products/categories/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function listSuppliers(token: string, filter?: CatalogListFilter) {
  return apiFetch<Supplier[]>(buildCatalogPath('/products/suppliers', filter), {
    token,
  });
}

export function createSupplier(token: string, input: SupplierInput) {
  return apiFetch<Supplier>('/products/suppliers', {
    body: input,
    method: 'POST',
    token,
  });
}

export function updateSupplier(
  token: string,
  id: string,
  input: Partial<SupplierInput>,
) {
  return apiFetch<Supplier>(`/products/suppliers/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deactivateSupplier(token: string, id: string) {
  return apiFetch<Supplier>(`/products/suppliers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function createStockIn(token: string, input: StockInInput) {
  return apiFetch<InventoryOperationResponse>('/inventory/stock-in', {
    body: input,
    method: 'POST',
    token,
  });
}

export function adjustStock(token: string, input: AdjustStockInput) {
  return apiFetch<InventoryOperationResponse>('/inventory/adjustments', {
    body: input,
    method: 'POST',
    token,
  });
}

export function getInventorySummary(token: string) {
  return apiFetch<InventorySummary>('/inventory/summary', {
    token,
  });
}

export function getDashboard(token: string, date?: string) {
  return apiFetch<DashboardResponse>(buildDashboardPath(date), {
    token,
  });
}

export function listProductMovements(token: string, productId: string) {
  return apiFetch<InventoryMovement[]>(
    `/inventory/products/${encodeURIComponent(productId)}/movements`,
    {
      token,
    },
  );
}

export function getQuote(token: string, id: string) {
  return apiFetch<QuoteDetail>(`/quotes/${encodeURIComponent(id)}`, {
    token,
  });
}

export function getSale(token: string, id: string) {
  return apiFetch<SaleDetail>(`/sales/${encodeURIComponent(id)}`, {
    token,
  });
}

export function getCurrentCashSession(token: string) {
  return apiFetch<CashSessionSummary | null>('/cash-sessions/current', {
    token,
  });
}

export function listCashSessions(token: string) {
  return apiFetch<CashSessionSummary[]>('/cash-sessions', {
    token,
  });
}

export function getCashSession(token: string, id: string) {
  return apiFetch<CashSessionDetail>(
    `/cash-sessions/${encodeURIComponent(id)}`,
    {
      token,
    },
  );
}

export function getCashSessionReport(token: string, id: string) {
  return apiFetch<CashSessionReport>(
    `/cash-sessions/${encodeURIComponent(id)}/report`,
    {
      token,
    },
  );
}

export function listSalePayments(token: string, saleId: string) {
  return apiFetch<Payment[]>(
    `/sales/${encodeURIComponent(saleId)}/payments`,
    {
      token,
    },
  );
}

export function createQuote(token: string, input: QuoteInput) {
  return apiFetch<QuoteDetail>('/quotes', {
    body: input,
    method: 'POST',
    token,
  });
}

export function createSale(token: string, input: SaleInput) {
  return apiFetch<SaleDetail>('/sales', {
    body: input,
    method: 'POST',
    token,
  });
}

export function createSalePayment(
  token: string,
  saleId: string,
  input: PaymentInput,
) {
  return apiFetch<Payment>(
    `/sales/${encodeURIComponent(saleId)}/payments`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function openCashSession(token: string, input: OpenCashSessionInput) {
  return apiFetch<CashSessionSummary>('/cash-sessions/open', {
    body: input,
    method: 'POST',
    token,
  });
}

export function closeCashSession(
  token: string,
  id: string,
  input: CloseCashSessionInput,
) {
  return apiFetch<CashSessionReport>(
    `/cash-sessions/${encodeURIComponent(id)}/close`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function createCashMovement(
  token: string,
  cashSessionId: string,
  input: CreateCashMovementInput,
) {
  return apiFetch<CashMovement>(
    `/cash-sessions/${encodeURIComponent(cashSessionId)}/movements`,
    {
      body: input,
      method: 'POST',
      token,
    },
  );
}

export function voidCashMovement(token: string, id: string, reason: string) {
  return apiFetch<CashMovement>(
    `/cash-movements/${encodeURIComponent(id)}/void`,
    {
      body: { reason },
      method: 'POST',
      token,
    },
  );
}

export function createQuickQuote(token: string, input: QuoteInput) {
  return apiFetch<QuoteDetail>('/quotes/quick', {
    body: input,
    method: 'POST',
    token,
  });
}

export function createSaleFromQuote(token: string, quoteId: string) {
  return apiFetch<SaleDetail>(
    `/sales/from-quote/${encodeURIComponent(quoteId)}`,
    {
      method: 'POST',
      token,
    },
  );
}

export function createSaleFromWorkSession(
  token: string,
  workSessionId: string,
) {
  return apiFetch<SaleDetail>(
    `/sales/from-work-session/${encodeURIComponent(workSessionId)}`,
    {
      method: 'POST',
      token,
    },
  );
}

export function confirmSale(token: string, id: string) {
  return apiFetch<SaleDetail>(`/sales/${encodeURIComponent(id)}/confirm`, {
    method: 'POST',
    token,
  });
}

export function cancelSale(token: string, id: string, reason: string) {
  return apiFetch<SaleDetail>(`/sales/${encodeURIComponent(id)}/cancel`, {
    body: { reason },
    method: 'POST',
    token,
  });
}

export function voidSale(token: string, id: string, reason: string) {
  return apiFetch<SaleDetail>(`/sales/${encodeURIComponent(id)}/void`, {
    body: { reason },
    method: 'POST',
    token,
  });
}

export function voidPayment(token: string, id: string, reason: string) {
  return apiFetch<Payment>(`/payments/${encodeURIComponent(id)}/void`, {
    body: { reason },
    method: 'POST',
    token,
  });
}

export function updateQuote(token: string, id: string, input: QuoteInput) {
  return apiFetch<QuoteDetail>(`/quotes/${encodeURIComponent(id)}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function sendQuote(token: string, id: string) {
  return transitionQuote(token, id, 'send');
}

export function acceptQuote(token: string, id: string) {
  return transitionQuote(token, id, 'accept');
}

export function rejectQuote(token: string, id: string) {
  return transitionQuote(token, id, 'reject');
}

export function cancelQuote(token: string, id: string) {
  return transitionQuote(token, id, 'cancel');
}

export function generateQuoteDocument(token: string, id: string) {
  return apiFetch<GeneratedDocument>(
    `/quotes/${encodeURIComponent(id)}/documents`,
    {
      method: 'POST',
      token,
    },
  );
}

export function listQuoteDocuments(token: string, id: string) {
  return apiFetch<GeneratedDocument[]>(
    `/quotes/${encodeURIComponent(id)}/documents`,
    {
      token,
    },
  );
}

export function listDocumentTemplates(
  token: string,
  filter?: {
    active?: boolean;
    type?: DocumentTemplateType;
  },
) {
  const params = new URLSearchParams();

  if (filter?.active !== undefined) {
    params.set('active', String(filter.active));
  }

  if (filter?.type) {
    params.set('type', filter.type);
  }

  const query = params.toString();
  return apiFetch<DocumentTemplate[]>(
    query ? `/documents/templates?${query}` : '/documents/templates',
    { token },
  );
}

export function updateDocumentTemplate(
  token: string,
  id: string,
  input: Partial<{
    active: boolean;
    description: string | null;
    name: string;
    type: DocumentTemplateType;
    definition: DocumentTemplateDefinition;
  }>,
) {
  return apiFetch<DocumentTemplate>(`/documents/templates/${id}`, {
    body: input,
    method: 'PATCH',
    token,
  });
}

export function deactivateDocumentTemplate(token: string, id: string) {
  return apiFetch<DocumentTemplate>(`/documents/templates/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function uploadDocumentTemplateBackground(
  token: string,
  id: string,
  file: File,
) {
  const body = new FormData();
  body.append('file', file);

  return apiFetch<DocumentTemplate>(`/documents/templates/${id}/background`, {
    body,
    method: 'POST',
    token,
  });
}

export function generateDocument(
  token: string,
  input: GeneratePrescriptionInput,
) {
  return apiFetch<GeneratedDocument>('/documents/generate', {
    body: input,
    method: 'POST',
    token,
  });
}

export function listGeneratedDocuments(
  token: string,
  entityType: DocumentEntityType,
  entityId: string,
) {
  return apiFetch<GeneratedDocument[]>(
    `/documents/entity/${entityType}/${encodeURIComponent(entityId)}`,
    { token },
  );
}

export async function getGeneratedDocumentFileBlob(token: string, id: string) {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/documents/${id}/file`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiError(0, {
      code: 'API_UNAVAILABLE',
      message: 'No fue posible conectar con la API.',
    });
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    const payload = (await response.json().catch(() => null)) as
      | ApiErrorResponse
      | null;
    const errorPayload =
      payload?.success === false
        ? payload.error
        : {
            code: response.statusText || 'REQUEST_FAILED',
            message: 'The generated document request failed.',
          };

    throw new ApiError(
      response.status,
      errorPayload,
      payload?.success === false ? payload.meta : undefined,
    );
  }

  return response.blob();
}

export const customersApi = {
  create: createCustomer,
  delete: deleteCustomer,
  list: listCustomers,
  update: updateCustomer,
};

export const subjectsApi = {
  create: createSubject,
  delete: deleteSubject,
  list: listSubjects,
  update: updateSubject,
};

export const bookingsApi = {
  create: createBooking,
  delete: deleteBooking,
  list: listBookings,
  update: updateBooking,
};

export const subjectRecordsApi = {
  create: createSubjectRecord,
  delete: deleteSubjectRecord,
  list: listSubjectRecords,
  update: updateSubjectRecord,
};

function buildSearchPath(path: string, search?: string) {
  const trimmedSearch = search?.trim();

  if (!trimmedSearch) {
    return path;
  }

  const params = new URLSearchParams({
    search: trimmedSearch,
  });

  return `${path}?${params.toString()}`;
}

function buildUsersPath(path: string, filter?: UserListFilter) {
  const params = new URLSearchParams();

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  if (filter?.role) {
    params.set('role', filter.role);
  }

  if (filter?.active !== undefined) {
    params.set('active', String(filter.active));
  }

  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

function buildNotificationsPath(filter?: NotificationListFilter) {
  const params = new URLSearchParams();

  if (filter?.status) {
    params.set('status', filter.status);
  }

  if (filter?.category) {
    params.set('category', filter.category);
  }

  if (filter?.severity) {
    params.set('severity', filter.severity);
  }

  if (filter?.limit !== undefined) {
    params.set('limit', String(filter.limit));
  }

  const queryString = params.toString();
  return queryString ? `/notifications?${queryString}` : '/notifications';
}

function buildPrivacyRequestsPath(filter?: PrivacyRequestListFilter) {
  const params = new URLSearchParams();

  if (filter?.status) {
    params.set('status', filter.status);
  }

  if (filter?.type) {
    params.set('type', filter.type);
  }

  if (filter?.customerId) {
    params.set('customerId', filter.customerId);
  }

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  const queryString = params.toString();
  return queryString ? `/privacy-requests?${queryString}` : '/privacy-requests';
}

function buildAppointmentPath(
  range?: AppointmentRangeInput,
  path = '/appointments',
) {
  const params = new URLSearchParams();

  if (range?.from) {
    params.set('from', range.from);
  }

  if (range?.to) {
    params.set('to', range.to);
  }

  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

function buildCustomFieldDefinitionsPath(
  filter?: CustomFieldDefinitionsFilter,
) {
  const params = new URLSearchParams();

  if (filter?.entityType) {
    params.set('entityType', filter.entityType);
  }

  if (filter?.active !== undefined) {
    params.set('active', String(filter.active));
  }

  const queryString = params.toString();
  return queryString
    ? `/custom-fields/definitions?${queryString}`
    : '/custom-fields/definitions';
}

function buildWorkSessionsPath(filter?: WorkSessionListFilter) {
  const params = new URLSearchParams();

  if (filter?.status) {
    params.set('status', filter.status);
  }

  if (filter?.petId) {
    params.set('petId', filter.petId);
  }

  if (filter?.tutorId) {
    params.set('tutorId', filter.tutorId);
  }

  if (filter?.professionalId) {
    params.set('professionalId', filter.professionalId);
  }

  if (filter?.from) {
    params.set('from', filter.from);
  }

  if (filter?.to) {
    params.set('to', filter.to);
  }

  const queryString = params.toString();
  return queryString ? `/work-sessions?${queryString}` : '/work-sessions';
}

function buildQuotesPath(filter?: QuoteListFilter) {
  const params = new URLSearchParams();

  if (filter?.status) {
    params.set('status', filter.status);
  }

  if (filter?.tutorId) {
    params.set('tutorId', filter.tutorId);
  }

  if (filter?.petId) {
    params.set('petId', filter.petId);
  }

  if (filter?.workSessionId) {
    params.set('workSessionId', filter.workSessionId);
  }

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  const queryString = params.toString();
  return queryString ? `/quotes?${queryString}` : '/quotes';
}

function buildSalesPath(filter?: SaleListFilter) {
  const params = new URLSearchParams();

  if (filter?.status) {
    params.set('status', filter.status);
  }

  if (filter?.sourceType) {
    params.set('sourceType', filter.sourceType);
  }

  if (filter?.tutorId) {
    params.set('tutorId', filter.tutorId);
  }

  if (filter?.petId) {
    params.set('petId', filter.petId);
  }

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  const queryString = params.toString();
  return queryString ? `/sales?${queryString}` : '/sales';
}

function buildProductsPath(filter?: ProductListFilter) {
  const params = new URLSearchParams();

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  if (filter?.active !== undefined) {
    params.set('active', String(filter.active));
  }

  if (filter?.categoryId) {
    params.set('categoryId', filter.categoryId);
  }

  if (filter?.supplierId) {
    params.set('supplierId', filter.supplierId);
  }

  const queryString = params.toString();
  return queryString ? `/products?${queryString}` : '/products';
}

function buildDashboardPath(date?: string) {
  const trimmedDate = date?.trim();

  if (!trimmedDate) {
    return '/reports/dashboard';
  }

  const params = new URLSearchParams({ date: trimmedDate });
  return `/reports/dashboard?${params.toString()}`;
}

function buildCatalogPath(path: string, filter?: CatalogListFilter) {
  const params = new URLSearchParams();

  if (filter?.search?.trim()) {
    params.set('search', filter.search.trim());
  }

  if (filter?.active !== undefined) {
    params.set('active', String(filter.active));
  }

  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

function transitionQuote(
  token: string,
  id: string,
  transition: 'accept' | 'cancel' | 'reject' | 'send',
) {
  return apiFetch<QuoteDetail>(
    `/quotes/${encodeURIComponent(id)}/${transition}`,
    {
      method: 'POST',
      token,
    },
  );
}

function isApiSuccessResponse<T>(
  payload: unknown,
): payload is ApiSuccessResponse<T> {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    (payload as { success: unknown }).success === true &&
    'data' in payload
  );
}

function isApiErrorResponse(payload: unknown): payload is ApiErrorResponse {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    (payload as { success: unknown }).success === false &&
    'error' in payload
  );
}

function getFilenameFromContentDisposition(header: string | null) {
  if (!header) {
    return null;
  }

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  const rawFilename =
    utf8Match?.[1] ?? /filename="?([^";]+)"?/i.exec(header)?.[1];

  if (!rawFilename) {
    return null;
  }

  const decodedFilename = decodeURIComponent(rawFilename.trim());
  return decodedFilename.replace(/[\\/]/g, '-');
}

function buildAttachmentsPath(
  entityType: AttachmentEntityType,
  entityId: string,
  category?: AttachmentCategory,
) {
  const params = new URLSearchParams();

  if (category) {
    params.set('category', category);
  }

  const queryString = params.toString();
  const path = `/attachments/entity/${entityType}/${encodeURIComponent(entityId)}`;
  return queryString ? `${path}?${queryString}` : path;
}
