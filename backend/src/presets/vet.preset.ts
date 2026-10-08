import { PresetDefinition } from './preset.types';

export const vetPreset: PresetDefinition = {
  id: 'VET',
  version: 1,
  labels: {
    booking: {
      singular: 'Cita',
      plural: 'Citas',
    },
    customer: {
      singular: 'Tutor',
      plural: 'Tutores',
    },
    product: {
      singular: 'Producto',
      plural: 'Productos',
    },
    quote: {
      singular: 'Cotizacion',
      plural: 'Cotizaciones',
    },
    reminder: {
      singular: 'Recordatorio',
      plural: 'Recordatorios',
    },
    sale: {
      singular: 'Venta',
      plural: 'Ventas',
    },
    service: {
      singular: 'Servicio',
      plural: 'Servicios',
    },
    settings: {
      singular: 'Configuracion',
      plural: 'Configuracion',
    },
    subject: {
      singular: 'Mascota',
      plural: 'Mascotas',
    },
    subjectRecord: {
      singular: 'Ficha clinica',
      plural: 'Fichas clinicas',
    },
    team: {
      singular: 'Equipo',
      plural: 'Equipo',
    },
    workSession: {
      singular: 'Atencion',
      plural: 'Atenciones',
    },
  },
};
