import {
  BellRing,
  Banknote,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  PawPrint,
  Settings,
  ShoppingCart,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  ClipboardPlus,
  Users,
  Boxes,
  type LucideIcon,
} from 'lucide-react';
import type {
  BusinessSettings,
  UserRole,
} from '../api/vetlite-api';
import type { LiteCoreLabelKey, LiteCoreLabels } from './presets';

type NavigationModule = keyof BusinessSettings['modules'];
type NavigationSectionId = 'administration' | 'management' | 'workspace';

export type NavigationItem = {
  icon: LucideIcon;
  id: string;
  label: string;
  labelKey?: LiteCoreLabelKey;
  module?: NavigationModule;
  roles?: UserRole[];
  to: string;
};

export type NavigationSection = {
  id: NavigationSectionId;
  items: NavigationItem[];
  label: string;
};

type NavigationRegistryItem = Omit<NavigationItem, 'label'> & {
  fallbackLabel: string;
  section: NavigationSectionId;
};

const sectionLabels: Record<NavigationSectionId, string> = {
  workspace: 'Trabajo diario',
  management: 'Gestion',
  administration: 'Administracion',
};

// This registry is the frontend navigation source of truth. Business settings
// decide visibility and wording, while backend guards remain responsible for
// security.
const navigationRegistry: NavigationRegistryItem[] = [
  {
    fallbackLabel: 'Inicio',
    icon: LayoutDashboard,
    id: 'dashboard',
    section: 'workspace',
    to: '/',
  },
  {
    fallbackLabel: 'Citas',
    icon: CalendarDays,
    id: 'bookings',
    labelKey: 'booking',
    module: 'agenda',
    section: 'workspace',
    to: '/appointments',
  },
  {
    fallbackLabel: 'Recordatorios',
    icon: BellRing,
    id: 'reminders',
    labelKey: 'reminder',
    section: 'workspace',
    to: '/reminders',
  },
  {
    fallbackLabel: 'Atenciones',
    icon: ClipboardPlus,
    id: 'work-sessions',
    labelKey: 'workSession',
    section: 'workspace',
    to: '/work-sessions',
  },
  {
    fallbackLabel: 'Tutores',
    icon: Users,
    id: 'customers',
    labelKey: 'customer',
    section: 'management',
    to: '/tutors',
  },
  {
    fallbackLabel: 'Mascotas',
    icon: PawPrint,
    id: 'subjects',
    labelKey: 'subject',
    section: 'management',
    to: '/pets',
  },
  {
    fallbackLabel: 'Servicios',
    icon: Stethoscope,
    id: 'services',
    labelKey: 'service',
    section: 'management',
    to: '/services',
  },
  {
    fallbackLabel: 'Fichas clinicas',
    icon: ClipboardList,
    id: 'subject-records',
    labelKey: 'subjectRecord',
    section: 'management',
    to: '/clinical-records',
  },
  {
    fallbackLabel: 'Documentos',
    icon: FileText,
    id: 'documents',
    module: 'documents',
    section: 'management',
    to: '/documents',
  },
  {
    fallbackLabel: 'Cotizaciones',
    icon: ClipboardList,
    id: 'quotes',
    labelKey: 'quote',
    module: 'quotes',
    section: 'management',
    to: '/quotes',
  },
  {
    fallbackLabel: 'Ventas',
    icon: ShoppingCart,
    id: 'sales',
    labelKey: 'sale',
    module: 'sales',
    section: 'management',
    to: '/sales',
  },
  {
    fallbackLabel: 'Caja',
    icon: Banknote,
    id: 'cash-register',
    module: 'sales',
    section: 'management',
    to: '/cash-register',
  },
  {
    fallbackLabel: 'Productos',
    icon: Boxes,
    id: 'products',
    labelKey: 'product',
    module: 'inventory',
    section: 'management',
    to: '/products',
  },
  {
    fallbackLabel: 'Campos personalizados',
    icon: SlidersHorizontal,
    id: 'custom-fields',
    module: 'customFields',
    section: 'administration',
    to: '/custom-fields',
  },
  {
    fallbackLabel: 'Equipo',
    icon: Users,
    id: 'team',
    labelKey: 'team',
    roles: ['ADMIN'],
    section: 'administration',
    to: '/users',
  },
  {
    fallbackLabel: 'Privacidad',
    icon: ShieldCheck,
    id: 'privacy-requests',
    roles: ['ADMIN'],
    section: 'administration',
    to: '/privacy-requests',
  },
  {
    fallbackLabel: 'Configuracion',
    icon: Settings,
    id: 'settings',
    labelKey: 'settings',
    section: 'administration',
    to: '/settings',
  },
];

export function buildNavigation(input: {
  labels: LiteCoreLabels;
  modules?: BusinessSettings['modules'];
  role?: UserRole;
}): NavigationSection[] {
  return (Object.keys(sectionLabels) as NavigationSectionId[])
    .map((sectionId) => ({
      id: sectionId,
      label: sectionLabels[sectionId],
      items: navigationRegistry
        .filter((item) => item.section === sectionId)
        .filter((item) => isItemVisible(item, input.modules, input.role))
        .map(({ fallbackLabel, section: _section, ...item }) => ({
          ...item,
          label: item.labelKey
            ? input.labels[item.labelKey]?.plural ?? fallbackLabel
            : fallbackLabel,
        })),
    }))
    .filter((section) => section.items.length > 0);
}

function isItemVisible(
  item: NavigationRegistryItem,
  modules?: BusinessSettings['modules'],
  role?: UserRole,
) {
  if (item.roles && (!role || !item.roles.includes(role))) {
    return false;
  }

  return !item.module || modules === undefined || modules[item.module];
}
