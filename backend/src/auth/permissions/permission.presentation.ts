import { PERMISSIONS, Permission } from './permission.registry';

export type PermissionPresentation = {
  key: Permission;
  module: string;
  label: string;
  description?: string;
};

export const PERMISSION_PRESENTATION = Object.freeze({
  [PERMISSIONS.usersRead]: {
    key: PERMISSIONS.usersRead,
    module: 'Equipo',
    label: 'Ver usuarios',
    description: 'Consulta usuarios internos y profesionales activos.',
  },
  [PERMISSIONS.usersManage]: {
    key: PERMISSIONS.usersManage,
    module: 'Equipo',
    label: 'Administrar usuarios',
    description: 'Crea y actualiza usuarios, roles y estado operativo.',
  },
  [PERMISSIONS.settingsManage]: {
    key: PERMISSIONS.settingsManage,
    module: 'Configuracion',
    label: 'Administrar configuracion',
    description: 'Edita datos del negocio, modulos y labels visibles.',
  },
  [PERMISSIONS.customersRead]: {
    key: PERMISSIONS.customersRead,
    module: 'Clientes',
    label: 'Ver clientes',
    description: 'Consulta tutores o clientes registrados.',
  },
  [PERMISSIONS.customersWrite]: {
    key: PERMISSIONS.customersWrite,
    module: 'Clientes',
    label: 'Crear y editar clientes',
    description: 'Registra y mantiene datos operativos de clientes.',
  },
  [PERMISSIONS.customersDelete]: {
    key: PERMISSIONS.customersDelete,
    module: 'Clientes',
    label: 'Eliminar clientes',
    description: 'Ejecuta borrados protegidos por reglas de integridad.',
  },
  [PERMISSIONS.subjectsRead]: {
    key: PERMISSIONS.subjectsRead,
    module: 'Sujetos',
    label: 'Ver sujetos',
    description: 'Consulta mascotas, pacientes o sujetos atendidos.',
  },
  [PERMISSIONS.subjectsWrite]: {
    key: PERMISSIONS.subjectsWrite,
    module: 'Sujetos',
    label: 'Crear y editar sujetos',
    description: 'Registra y actualiza datos operativos del sujeto.',
  },
  [PERMISSIONS.subjectsDelete]: {
    key: PERMISSIONS.subjectsDelete,
    module: 'Sujetos',
    label: 'Eliminar sujetos',
    description: 'Ejecuta borrados protegidos por reglas de integridad.',
  },
  [PERMISSIONS.subjectRecordsRead]: {
    key: PERMISSIONS.subjectRecordsRead,
    module: 'Registros',
    label: 'Ver registros',
    description: 'Consulta fichas o registros asociados al sujeto.',
  },
  [PERMISSIONS.subjectRecordsWrite]: {
    key: PERMISSIONS.subjectRecordsWrite,
    module: 'Registros',
    label: 'Crear y editar registros',
    description: 'Mantiene registros operativos o clinicos con metadata segura.',
  },
  [PERMISSIONS.subjectRecordsDelete]: {
    key: PERMISSIONS.subjectRecordsDelete,
    module: 'Registros',
    label: 'Eliminar registros',
    description: 'Ejecuta borrados sensibles protegidos para administracion.',
  },
  [PERMISSIONS.bookingsRead]: {
    key: PERMISSIONS.bookingsRead,
    module: 'Agenda',
    label: 'Ver reservas',
    description: 'Consulta agenda, citas o reservas.',
  },
  [PERMISSIONS.bookingsWrite]: {
    key: PERMISSIONS.bookingsWrite,
    module: 'Agenda',
    label: 'Gestionar reservas',
    description: 'Crea y actualiza citas o reservas operativas.',
  },
  [PERMISSIONS.bookingsDelete]: {
    key: PERMISSIONS.bookingsDelete,
    module: 'Agenda',
    label: 'Eliminar reservas',
    description: 'Ejecuta borrados protegidos de agenda.',
  },
  [PERMISSIONS.servicesRead]: {
    key: PERMISSIONS.servicesRead,
    module: 'Servicios',
    label: 'Ver servicios',
    description: 'Consulta catalogo de servicios.',
  },
  [PERMISSIONS.servicesWrite]: {
    key: PERMISSIONS.servicesWrite,
    module: 'Servicios',
    label: 'Crear y editar servicios',
    description: 'Mantiene el catalogo operativo de servicios.',
  },
  [PERMISSIONS.servicesDelete]: {
    key: PERMISSIONS.servicesDelete,
    module: 'Servicios',
    label: 'Eliminar servicios',
    description: 'Ejecuta borrados administrativos del catalogo.',
  },
  [PERMISSIONS.workSessionsRead]: {
    key: PERMISSIONS.workSessionsRead,
    module: 'Atenciones',
    label: 'Ver atenciones',
    description: 'Consulta sesiones de trabajo o atenciones.',
  },
  [PERMISSIONS.workSessionsManage]: {
    key: PERMISSIONS.workSessionsManage,
    module: 'Atenciones',
    label: 'Gestionar atenciones',
    description: 'Opera atenciones con reglas de asignacion para STAFF.',
  },
  [PERMISSIONS.inventoryRead]: {
    key: PERMISSIONS.inventoryRead,
    module: 'Inventario',
    label: 'Ver inventario',
    description: 'Consulta stock, movimientos y resumen operativo.',
  },
  [PERMISSIONS.inventoryAdjust]: {
    key: PERMISSIONS.inventoryAdjust,
    module: 'Inventario',
    label: 'Ajustar inventario',
    description: 'Registra entradas o ajustes de stock auditados.',
  },
  [PERMISSIONS.productsRead]: {
    key: PERMISSIONS.productsRead,
    module: 'Productos',
    label: 'Ver productos',
    description: 'Consulta productos, categorias y proveedores.',
  },
  [PERMISSIONS.productsManage]: {
    key: PERMISSIONS.productsManage,
    module: 'Productos',
    label: 'Administrar productos',
    description: 'Crea y mantiene productos, categorias y proveedores.',
  },
  [PERMISSIONS.quotesRead]: {
    key: PERMISSIONS.quotesRead,
    module: 'Cotizaciones',
    label: 'Ver cotizaciones',
    description: 'Consulta cotizaciones y documentos asociados.',
  },
  [PERMISSIONS.quotesManage]: {
    key: PERMISSIONS.quotesManage,
    module: 'Cotizaciones',
    label: 'Gestionar cotizaciones',
    description: 'Crea, edita y transiciona cotizaciones segun reglas.',
  },
  [PERMISSIONS.salesRead]: {
    key: PERMISSIONS.salesRead,
    module: 'Ventas',
    label: 'Ver ventas',
    description: 'Consulta ventas internas y saldos.',
  },
  [PERMISSIONS.salesCreate]: {
    key: PERMISSIONS.salesCreate,
    module: 'Ventas',
    label: 'Crear ventas',
    description: 'Registra ventas directas o desde flujos operativos.',
  },
  [PERMISSIONS.salesConfirm]: {
    key: PERMISSIONS.salesConfirm,
    module: 'Ventas',
    label: 'Confirmar ventas',
    description: 'Confirma ventas y aplica reglas de stock cuando corresponde.',
  },
  [PERMISSIONS.salesCancel]: {
    key: PERMISSIONS.salesCancel,
    module: 'Ventas',
    label: 'Cancelar ventas',
    description: 'Cancela ventas permitidas por estado y autoria.',
  },
  [PERMISSIONS.paymentsRead]: {
    key: PERMISSIONS.paymentsRead,
    module: 'Pagos',
    label: 'Ver pagos',
    description: 'Consulta pagos y estado financiero de ventas.',
  },
  [PERMISSIONS.paymentsCreate]: {
    key: PERMISSIONS.paymentsCreate,
    module: 'Pagos',
    label: 'Registrar pagos',
    description: 'Registra pagos o abonos segun caja y estado de venta.',
  },
  [PERMISSIONS.paymentsVoid]: {
    key: PERMISSIONS.paymentsVoid,
    module: 'Pagos',
    label: 'Anular pagos',
    description: 'Anula pagos activos con trazabilidad administrativa.',
  },
  [PERMISSIONS.cashRead]: {
    key: PERMISSIONS.cashRead,
    module: 'Caja',
    label: 'Ver caja',
    description: 'Consulta caja actual, historial y reportes.',
  },
  [PERMISSIONS.cashOpen]: {
    key: PERMISSIONS.cashOpen,
    module: 'Caja',
    label: 'Abrir caja',
    description: 'Inicia una caja diaria o turno de caja.',
  },
  [PERMISSIONS.cashClose]: {
    key: PERMISSIONS.cashClose,
    module: 'Caja',
    label: 'Cerrar caja',
    description: 'Cierra caja con conteo, diferencia y auditoria.',
  },
  [PERMISSIONS.cashMovement]: {
    key: PERMISSIONS.cashMovement,
    module: 'Caja',
    label: 'Gestionar movimientos de caja',
    description: 'Registra o anula movimientos administrativos de caja.',
  },
  [PERMISSIONS.documentsGenerate]: {
    key: PERMISSIONS.documentsGenerate,
    module: 'Documentos',
    label: 'Generar documentos',
    description: 'Genera documentos o PDFs desde flujos permitidos.',
  },
  [PERMISSIONS.documentsRead]: {
    key: PERMISSIONS.documentsRead,
    module: 'Documentos',
    label: 'Ver documentos',
    description: 'Lista y descarga documentos generados autorizados.',
  },
  [PERMISSIONS.documentTemplatesManage]: {
    key: PERMISSIONS.documentTemplatesManage,
    module: 'Documentos',
    label: 'Administrar plantillas',
    description: 'Crea y mantiene plantillas y fondos documentales.',
  },
  [PERMISSIONS.attachmentsManage]: {
    key: PERMISSIONS.attachmentsManage,
    module: 'Adjuntos',
    label: 'Gestionar adjuntos',
    description: 'Sube, lista, marca principal y elimina adjuntos permitidos.',
  },
  [PERMISSIONS.customFieldsManageDefinitions]: {
    key: PERMISSIONS.customFieldsManageDefinitions,
    module: 'Campos personalizados',
    label: 'Administrar definiciones',
    description: 'Crea y mantiene definiciones de campos personalizados.',
  },
  [PERMISSIONS.reportsView]: {
    key: PERMISSIONS.reportsView,
    module: 'Reportes',
    label: 'Ver reportes',
    description: 'Consulta reportes operativos o administrativos futuros.',
  },
  [PERMISSIONS.exportsPersonalData]: {
    key: PERMISSIONS.exportsPersonalData,
    module: 'Exportaciones',
    label: 'Exportar datos personales',
    description: 'Exporta datos sensibles con control y auditoria futura.',
  },
} satisfies Readonly<Record<Permission, PermissionPresentation>>);

export function getPermissionPresentation(
  permission: Permission,
): PermissionPresentation {
  return PERMISSION_PRESENTATION[permission];
}
