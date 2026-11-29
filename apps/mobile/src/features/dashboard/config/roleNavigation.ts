import {
  BookOpen,
  Bot,
  GraduationCap,
  Lightbulb,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  Headset,
  House,
  MonitorPlay,
  TrendingUp,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';

import type { Clay3DKind } from '@/components/Clay3DIcon';

export type DashboardRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

export type SidebarNavigationItem = {
  /** Icono 3D «arcilla» y color (de `categories`); si existe, el sidebar lo usa en lugar del Lucide (alumno y docente). */
  clay?: { color: 'green' | 'orange' | 'red'; kind: Clay3DKind };
  icon: LucideIcon;
  key: string;
  label: string;
  /** Contador opcional (p. ej. solicitudes pendientes del docente). Sin él, nada cambia. */
  badge?: number;
};

/** Navegación temporal por rol. Se completará mientras diseñamos cada dashboard. */
export const roleNavigation: Record<DashboardRole, SidebarNavigationItem[]> = {
  STUDENT: [
    { clay: { color: 'green', kind: 'monitor' }, icon: House, key: 'home', label: 'Inicio' },
    { clay: { color: 'red', kind: 'book' }, icon: BookOpen, key: 'courses', label: 'Cursos' },
    {
      clay: { color: 'orange', kind: 'clipboard' },
      icon: ClipboardList,
      key: 'tasks',
      label: 'Tareas',
    },
    {
      clay: { color: 'green', kind: 'calendar' },
      icon: CalendarDays,
      key: 'calendar',
      label: 'Calendario',
    },
    {
      clay: { color: 'orange', kind: 'trophy' },
      icon: TrendingUp,
      key: 'progress',
      label: 'Progreso',
    },
  ],
  /** Portal docente (EdTech_Portal_Docente §3): seis módulos, sin Cursos ni Agenda. */
  TEACHER: [
    { clay: { color: 'green', kind: 'monitor' }, icon: House, key: 'home', label: 'Inicio' },
    {
      clay: { color: 'red', kind: 'board' },
      icon: MonitorPlay,
      key: 'classroom',
      label: 'Aula en vivo',
    },
    {
      clay: { color: 'orange', kind: 'student' },
      icon: UsersRound,
      key: 'students',
      label: 'Estudiantes',
    },
    {
      clay: { color: 'green', kind: 'headset' },
      icon: Headset,
      key: 'attention',
      label: 'Atenciones',
    },
    {
      clay: { color: 'orange', kind: 'clipboard' },
      icon: ClipboardCheck,
      key: 'evaluations',
      label: 'Evaluaciones',
    },
    {
      clay: { color: 'red', kind: 'chart' },
      icon: ChartColumn,
      key: 'statistics',
      label: 'Estadísticas',
    },
  ],
  /** Panel de administrador (EdTech_Admin_Panel_Especificacion §2): siete módulos. */
  ADMIN: [
    { clay: { color: 'green', kind: 'monitor' }, icon: House, key: 'home', label: 'Inicio' },
    {
      clay: { color: 'orange', kind: 'student' },
      icon: UsersRound,
      key: 'students',
      label: 'Estudiantes',
    },
    {
      clay: { color: 'red', kind: 'teacher' },
      icon: GraduationCap,
      key: 'teachers',
      label: 'Docentes',
    },
    {
      clay: { color: 'green', kind: 'headset' },
      icon: Headset,
      key: 'attention',
      label: 'Atenciones',
    },
    {
      clay: { color: 'orange', kind: 'clipboard' },
      icon: ClipboardCheck,
      key: 'evaluations',
      label: 'Evaluaciones',
    },
    {
      clay: { color: 'red', kind: 'chart' },
      icon: ChartColumn,
      key: 'statistics',
      label: 'Estadísticas',
    },
    { clay: { color: 'green', kind: 'ai' }, icon: Bot, key: 'ai', label: 'Uso de IA y tokens' },
  ],
};

export const roleLabels: Record<DashboardRole, string> = {
  STUDENT: 'Estudiante',
  TEACHER: 'Docente',
  ADMIN: 'Administrador',
};

/**
 * Navegación del alumno de **Acompañamiento escolar** (propuesta de la fase visual). Mismo
 * sidebar y estilo que reforzamiento; solo cambia la lista. No altera la de reforzamiento.
 */
export const schoolSupportNavigation: SidebarNavigationItem[] = [
  { clay: { color: 'green', kind: 'monitor' }, icon: House, key: 'home', label: 'Inicio' },
  { clay: { color: 'red', kind: 'book' }, icon: Lightbulb, key: 'learn', label: 'Aprender' },
  {
    clay: { color: 'orange', kind: 'clipboard' },
    icon: ClipboardList,
    key: 'tasks',
    label: 'Mis tareas',
  },
  {
    clay: { color: 'green', kind: 'calendar' },
    icon: CalendarDays,
    key: 'calendar',
    label: 'Calendario',
  },
  {
    clay: { color: 'orange', kind: 'trophy' },
    icon: TrendingUp,
    key: 'progress',
    label: 'Progreso',
  },
];
