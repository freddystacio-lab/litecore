export const PERMISSIONS = {
  usersRead: 'users.read',
  usersManage: 'users.manage',
  settingsManage: 'settings.manage',
  customersRead: 'customers.read',
  customersWrite: 'customers.write',
  customersDelete: 'customers.delete',
  subjectsRead: 'subjects.read',
  subjectsWrite: 'subjects.write',
  subjectsDelete: 'subjects.delete',
  subjectRecordsRead: 'subject_records.read',
  subjectRecordsWrite: 'subject_records.write',
  subjectRecordsDelete: 'subject_records.delete',
  bookingsRead: 'bookings.read',
  bookingsWrite: 'bookings.write',
  bookingsDelete: 'bookings.delete',
  servicesRead: 'services.read',
  servicesWrite: 'services.write',
  servicesDelete: 'services.delete',
  workSessionsRead: 'work_sessions.read',
  workSessionsManage: 'work_sessions.manage',
  inventoryRead: 'inventory.read',
  inventoryAdjust: 'inventory.adjust',
  productsRead: 'products.read',
  productsManage: 'products.manage',
  quotesRead: 'quotes.read',
  quotesManage: 'quotes.manage',
  salesRead: 'sales.read',
  salesCreate: 'sales.create',
  salesConfirm: 'sales.confirm',
  salesCancel: 'sales.cancel',
  paymentsRead: 'payments.read',
  paymentsCreate: 'payments.create',
  paymentsVoid: 'payments.void',
  cashRead: 'cash.read',
  cashOpen: 'cash.open',
  cashClose: 'cash.close',
  cashMovement: 'cash.movement',
  documentsGenerate: 'documents.generate',
  documentsRead: 'documents.read',
  documentTemplatesManage: 'documents.templates.manage',
  attachmentsManage: 'attachments.manage',
  customFieldsManageDefinitions: 'custom_fields.manage_definitions',
  reportsView: 'reports.view',
  exportsPersonalData: 'exports.personal_data',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const CANONICAL_PERMISSIONS = Object.freeze(
  Object.values(PERMISSIONS),
) as readonly Permission[];

export function isPermission(value: string): value is Permission {
  return (CANONICAL_PERMISSIONS as readonly string[]).includes(value);
}
