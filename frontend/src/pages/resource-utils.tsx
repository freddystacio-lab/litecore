import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export function useRedirectOnUnauthorized(error: unknown) {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isApiError(error) && error.status === 401) {
      auth.clearSession();
      navigate('/login', { replace: true });
    }
  }, [auth, error, navigate]);
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="resource-state">
      <Loader2 className="spin" size={20} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  action,
  children,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="resource-state resource-state--empty">
      <Inbox size={24} aria-hidden="true" />
      <strong>{title}</strong>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  error,
  fallback,
  onRetry,
}: {
  error: unknown;
  fallback: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="resource-state resource-state--error"
      role="alert"
      data-error-code={isApiError(error) ? error.code : undefined}
    >
      <AlertTriangle size={22} aria-hidden="true" />
      <strong>{getApiErrorMessage(error, fallback)}</strong>
      {onRetry ? (
        <button
          className="button button--secondary"
          type="button"
          onClick={onRetry}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

export function FormAlert({
  error,
  fallback,
}: {
  error: unknown;
  fallback: string;
}) {
  return (
    <div
      className="form-alert"
      role="alert"
      data-error-code={isApiError(error) ? error.code : undefined}
    >
      {getApiErrorMessage(error, fallback)}
    </div>
  );
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (!isApiError(error)) {
    return fallback;
  }

  if (error.code === 'SECURITY_FEATURE_UNAVAILABLE') {
    return '2FA y CAPTCHA aun no estan disponibles. No se guardaron los cambios.';
  }

  if (error.code === 'API_UNAVAILABLE') {
    return 'No pudimos conectar con el servicio. Intenta nuevamente en unos momentos.';
  }

  if (error.code === 'PRIVACY_REQUEST_CUSTOMER_REQUIRED') {
    return 'Vincula un cliente antes de ejecutar esta accion.';
  }

  if (error.code === 'PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED') {
    return 'El cliente ya esta bloqueado.';
  }

  if (error.code === 'PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED') {
    return 'El cliente ya esta anonimizado.';
  }

  if (error.code === 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND') {
    return 'El cliente vinculado ya no existe o no esta disponible.';
  }

  if (error.code === 'PRIVACY_REQUEST_NOT_FOUND') {
    return 'La solicitud ya no existe o no esta disponible.';
  }

  if (error.status === 401) {
    return 'La sesion expiro o ya no es valida. Vuelve a iniciar sesion.';
  }

  if (error.status === 403) {
    if (error.code === 'WORK_SESSION_MANAGEMENT_DENIED') {
      return 'Solo el profesional asignado o un ADMIN puede gestionar esta atencion.';
    }

    if (error.code === 'WORK_SESSION_PROFESSIONAL_ASSIGNMENT_DENIED') {
      return 'Un usuario STAFF solo puede iniciar atenciones asignadas a si mismo.';
    }

    return 'No tienes permiso para esta accion. Se requiere rol ADMIN.';
  }

  if (error.status === 409) {
    if (error.code === 'BUSINESS_MODULE_DISABLED') {
      return 'Este modulo esta desactivado en la configuracion del negocio.';
    }

    return getConflictMessage(error.code, error.message);
  }

  if (error.status === 413) {
    return 'El archivo supera el tamano permitido.';
  }

  if (error.status === 400) {
    if (error.code === 'BUSINESS_SETTINGS_UPDATE_EMPTY') {
      return 'Modifica al menos un campo antes de guardar.';
    }

    if (error.code === 'PAYMENT_CARD_DATA_FORBIDDEN') {
      return 'No ingreses numeros completos de tarjeta.';
    }

    if (error.code === 'CASH_SESSION_CLOSING_NOTE_REQUIRED') {
      return 'Agrega una nota para explicar la diferencia de caja.';
    }

    if (error.code === 'PRODUCT_UPDATE_EMPTY') {
      return 'Modifica al menos un dato del producto antes de guardar.';
    }

    if (error.code === 'PRIVACY_REQUEST_UPDATE_EMPTY') {
      return 'Modifica al menos un campo de la solicitud antes de guardar.';
    }

    if (error.code === 'PRIVACY_REQUEST_RESOLUTION_REQUIRED') {
      return 'Agrega un resumen de resolucion para completar o rechazar la solicitud.';
    }

    if (error.code === 'PRIVACY_REQUEST_DUE_AT_INVALID') {
      return 'El vencimiento operativo no puede ser anterior a la recepcion.';
    }

    if (error.code === 'PRIVACY_REQUEST_TERMINAL_STATUS') {
      return 'La solicitud ya esta terminal y no permite cambiar su estado.';
    }

    if (error.code === 'PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED') {
      return 'Vincula un cliente antes de exportar datos personales.';
    }

    if (
      error.code === 'PRODUCT_CATEGORY_UPDATE_EMPTY' ||
      error.code === 'SUPPLIER_UPDATE_EMPTY'
    ) {
      return 'Modifica al menos un dato del catalogo antes de guardar.';
    }

    if (
      error.message?.includes('salePriceCents') ||
      error.message?.includes('unitCostCents') ||
      error.message?.includes('quantity') ||
      error.message?.includes('physicalStock') ||
      error.message?.includes('minimumStock')
    ) {
      return 'Revisa cantidad, precio o stock. Deben ser valores numericos validos.';
    }

    if (error.code === 'BUSINESS_SETTINGS_TIME_ZONE_INVALID') {
      return 'La zona horaria debe ser un identificador IANA valido.';
    }

    if (error.code === 'CUSTOM_FIELD_DEFINITION_UPDATE_EMPTY') {
      return 'Modifica al menos un dato del campo personalizado antes de guardar.';
    }

    if (
      error.code === 'CUSTOM_FIELD_SELECT_OPTIONS_REQUIRED' ||
      error.code === 'CUSTOM_FIELD_SELECT_OPTIONS_DUPLICATED' ||
      error.code === 'CUSTOM_FIELD_OPTIONS_ONLY_FOR_SELECT'
    ) {
      return 'Revisa las opciones del campo personalizado.';
    }

    if (
      error.code === 'CUSTOM_FIELD_REQUIRED_VALUE_MISSING' ||
      error.code === 'CUSTOM_FIELD_VALUE_TYPE_MISMATCH' ||
      error.code === 'CUSTOM_FIELD_DATE_INVALID' ||
      error.code === 'CUSTOM_FIELD_SELECT_OPTION_INVALID' ||
      error.code === 'CUSTOM_FIELD_UNKNOWN_KEY'
    ) {
      return 'Revisa los valores personalizados. Hay datos obligatorios o con formato invalido.';
    }

    if (error.code === 'ATTACHMENT_FILE_REQUIRED') {
      return 'Selecciona un archivo para subir.';
    }

    if (error.code === 'ATTACHMENT_FILE_TOO_LARGE') {
      return 'El archivo no puede superar 5 MB.';
    }

    if (error.code === 'ATTACHMENT_FILE_TYPE_NOT_ALLOWED') {
      return 'Usa un archivo JPEG, PNG, WebP o PDF valido.';
    }

    if (
      error.code === 'ATTACHMENT_PHOTO_REQUIRES_IMAGE' ||
      error.code === 'ATTACHMENT_PRIMARY_REQUIRES_PHOTO'
    ) {
      return 'La foto principal debe ser una imagen JPEG, PNG o WebP.';
    }

    if (error.code === 'REMINDER_APPOINTMENT_PET_MISMATCH') {
      return 'La cita seleccionada debe pertenecer a la misma mascota del recordatorio.';
    }

    if (error.code === 'WORK_SESSION_COMPLETION_CLINICAL_NOTES_REQUIRED') {
      return 'Ingresa notas clinicas para completar una atencion sin ficha previa.';
    }

    if (error.code === 'CLINICAL_RECORD_WORK_SESSION_PET_MISMATCH') {
      return 'La ficha clinica debe pertenecer a la misma mascota de la atencion.';
    }

    return 'Revisa los campos del formulario. Hay datos incompletos o con formato invalido.';
  }

  if (error.status === 404) {
    return 'El registro ya no existe o la relacion seleccionada no esta disponible.';
  }

  return error.message || fallback;
}

export function optionalText(value: string | null | undefined) {
  return value?.trim() ? value : 'No informado';
}

export function toNullableString(value: string | null | undefined) {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
}

export function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return Number(value);
}

export function formatDate(value: string | null | undefined) {
  if (!value) {
    return 'No informado';
  }

  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function toDateInputValue(value: string | null | undefined) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function dateInputToIso(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  return new Date(`${value}T00:00:00`).toISOString();
}

export function toDateTimeInputValue(value: string | null | undefined) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function dateTimeInputToIso(value: string) {
  return new Date(value).toISOString();
}

export function getDefaultAppointmentRange() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  const end = new Date(start);
  end.setMinutes(end.getMinutes() + 30);

  return {
    endAt: toDateTimeInputValue(end.toISOString()),
    startAt: toDateTimeInputValue(start.toISOString()),
  };
}

function getConflictMessage(code: string, message: string) {
  if (code === 'TUTOR_HAS_PETS') {
    return 'No se puede eliminar el tutor porque tiene mascotas asociadas.';
  }

  if (code === 'PET_HAS_RELATIONS') {
    return 'No se puede eliminar la mascota porque tiene citas, fichas clinicas, recordatorios o adjuntos asociados.';
  }

  if (code === 'APPOINTMENT_HAS_REMINDERS') {
    return 'No se puede eliminar la cita porque tiene recordatorios asociados.';
  }

  if (code === 'APPOINTMENT_TIME_CONFLICT') {
    return 'La mascota ya tiene una cita que cruza con ese horario.';
  }

  if (code === 'TUTOR_EMAIL_ALREADY_EXISTS') {
    return 'Ya existe otro tutor con ese email.';
  }

  if (code === 'SERVICE_HAS_APPOINTMENTS') {
    return 'No se puede eliminar el servicio porque tiene citas asociadas.';
  }

  if (code === 'SERVICE_NAME_ALREADY_EXISTS') {
    return 'Ya existe otro servicio con ese nombre.';
  }

  if (code === 'CUSTOM_FIELD_KEY_ALREADY_EXISTS') {
    return 'Ya existe un campo personalizado con esa clave para la entidad seleccionada.';
  }

  if (code === 'CUSTOM_FIELD_DEFINITION_HAS_VALUES') {
    return 'No se puede cambiar la entidad, clave o tipo porque el campo ya tiene valores guardados.';
  }

  if (code === 'CUSTOM_FIELD_OPTIONS_BREAK_EXISTING_VALUES') {
    return 'No se pueden quitar opciones porque dejarian valores existentes sin una opcion valida.';
  }

  if (code === 'WORK_SESSION_APPOINTMENT_STATUS_INVALID') {
    return 'Solo citas agendadas o confirmadas pueden iniciar una atencion.';
  }

  if (code === 'WORK_SESSION_APPOINTMENT_ALREADY_USED') {
    return 'Esta cita ya tiene una atencion asociada.';
  }

  if (code === 'WORK_SESSION_NOT_IN_PROGRESS') {
    return 'La atencion ya esta cerrada y no permite mas cambios.';
  }

  if (code === 'WORK_SESSION_SERVICE_INACTIVE') {
    return 'Solo puedes agregar servicios activos a la atencion.';
  }

  if (code === 'WORK_SESSION_SERVICE_ALREADY_ADDED') {
    return 'Ese servicio ya esta registrado en la atencion. Edita la cantidad.';
  }

  if (code === 'WORK_SESSION_PROFESSIONAL_INACTIVE') {
    return 'El profesional asignado debe estar activo.';
  }

  if (code === 'USER_EMAIL_ALREADY_EXISTS') {
    return 'Ya existe otro usuario con ese email.';
  }

  if (code === 'USER_LAST_ACTIVE_ADMIN_REQUIRED') {
    return 'Debe quedar al menos un administrador activo en el sistema.';
  }

  if (code === 'USER_SELF_DEACTIVATION_BLOCKED') {
    return 'No puedes desactivar tu propia cuenta desde la pantalla de usuarios.';
  }

  if (code === 'USER_SELF_ROLE_CHANGE_BLOCKED') {
    return 'No puedes cambiar tu propio rol desde la pantalla de usuarios.';
  }

  if (code === 'PRODUCT_BARCODE_ALREADY_EXISTS') {
    return 'Ya existe otro producto activo con ese barcode.';
  }

  if (code === 'PRODUCT_INTERNAL_CODE_ALREADY_EXISTS') {
    return 'Ya existe otro producto activo con ese codigo interno.';
  }

  if (code === 'PRODUCT_CATEGORY_NAME_ALREADY_EXISTS') {
    return 'Ya existe una categoria activa con ese nombre.';
  }

  if (code === 'INVENTORY_PRODUCT_INACTIVE') {
    return 'Producto inactivo. No se puede mover stock.';
  }

  if (code === 'INVENTORY_PRODUCT_DOES_NOT_CONTROL_STOCK') {
    return 'Este producto no controla stock.';
  }

  if (code === 'INVENTORY_ADJUSTMENT_NO_CHANGE') {
    return 'El ajuste no cambia el stock actual.';
  }

  if (code === 'INVENTORY_NEGATIVE_STOCK_NOT_ALLOWED') {
    return 'El movimiento dejaria stock negativo y fue bloqueado.';
  }

  if (code === 'STOCK_NOT_ENOUGH') {
    return 'Stock insuficiente para confirmar esta venta. Revisa cantidades o ajusta inventario.';
  }

  if (code === 'PAYMENT_OVERPAYMENT') {
    return 'El pago supera el saldo pendiente.';
  }

  if (code === 'PAYMENT_SALE_STATUS_NOT_ALLOWED') {
    return 'Esta venta no permite registrar pagos en su estado actual.';
  }

  if (code === 'CASH_SESSION_ALREADY_OPEN') {
    return 'Ya existe una caja abierta.';
  }

  if (code === 'CASH_SESSION_REQUIRED') {
    return 'Debes abrir caja antes de registrar pagos.';
  }

  if (code === 'CASH_SESSION_CLOSED') {
    return 'La caja ya esta cerrada.';
  }

  if (code === 'CASH_MOVEMENT_ALREADY_VOIDED') {
    return 'El movimiento ya fue anulado.';
  }

  if (code === 'PAYMENT_CASH_SESSION_CLOSED') {
    return 'No se puede anular un pago asociado a una caja cerrada.';
  }

  if (code === 'SALE_NOT_EDITABLE' || code === 'SALE_ALREADY_CONFIRMED') {
    return 'La venta ya no permite esa accion segun su estado actual.';
  }

  if (code === 'SALE_SOURCE_ALREADY_USED') {
    return 'Ese origen ya tiene una venta asociada.';
  }

  if (code === 'QUOTE_NOT_ACCEPTED') {
    return 'Solo una cotizacion aceptada puede convertirse en venta.';
  }

  if (code === 'WORK_SESSION_NOT_COMPLETED') {
    return 'Solo una atencion completada puede convertirse en venta.';
  }

  if (code === 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED') {
    return 'La atencion ya tiene una ficha clinica principal asociada.';
  }

  return message || 'La operacion no se pudo completar por una regla de negocio.';
}
