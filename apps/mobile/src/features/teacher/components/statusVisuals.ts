import {
  BookOpen,
  CircleAlert,
  CircleHelp,
  CirclePlay,
  ClipboardCheck,
  FileText,
  Hand,
  Headset,
  Pause,
  PencilLine,
  School,
  Search,
  Sparkles,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react-native';

import { status, type StatusColor } from '@/theme';

import type {
  AcademicStatus,
  ActivityKind,
  AppointmentStatus,
  Connection,
  Modality,
  RequestReason,
  TimelineKind,
} from '../ui/portalContract';

type Meta = { icon: LucideIcon; label: string };

/**
 * Estados académicos (ESTILO_VISUAL §10): color de `theme.status` + icono + etiqueta. El rojo
 * indica una situación que requiere intervención, nunca el valor del alumno.
 */
export const statusMeta: Record<AcademicStatus, Meta & { color: StatusColor; short: string }> = {
  AI_ASSISTANCE: { color: 'ai', icon: Sparkles, label: 'Consultando IA', short: 'Con IA' },
  IDLE: { color: 'idle', icon: Pause, label: 'Inactivo', short: 'Inactivo' },
  IN_ATTENTION: { color: 'attention', icon: Headset, label: 'En atención', short: 'En atención' },
  LEARNING: { color: 'learning', icon: BookOpen, label: 'Aprendiendo', short: 'Aprende' },
  NEEDS_INTERVENTION: {
    color: 'intervention',
    icon: CircleAlert,
    label: 'Requiere intervención',
    short: 'Intervención',
  },
  PRACTICING: { color: 'practicing', icon: PencilLine, label: 'Practicando', short: 'Practica' },
  WAITING_HELP: { color: 'waiting', icon: Hand, label: 'Esperando ayuda', short: 'Espera ayuda' },
};

/** Orden de la leyenda. */
export const STATUS_ORDER: AcademicStatus[] = [
  'LEARNING',
  'PRACTICING',
  'AI_ASSISTANCE',
  'WAITING_HELP',
  'NEEDS_INTERVENTION',
  'IN_ATTENTION',
  'IDLE',
];

export const statusPalette = (value: AcademicStatus) => status[statusMeta[value].color];

/** Conexión: dimensión independiente, en monocromo para no competir con el estado. */
export const connectionMeta: Record<Connection, Meta> = {
  OFFLINE: { icon: WifiOff, label: 'Desconectado' },
  ONLINE: { icon: Wifi, label: 'En línea' },
  UNKNOWN: { icon: CircleHelp, label: 'Sin datos' },
};

export const activityMeta: Record<ActivityKind, Meta> = {
  AI_CHAT: { icon: Sparkles, label: 'Chat con IA' },
  EXERCISE: { icon: PencilLine, label: 'Ejercicio' },
  RESOURCE: { icon: FileText, label: 'Recurso' },
  SEARCH: { icon: Search, label: 'Búsqueda' },
  VIDEO: { icon: CirclePlay, label: 'Video' },
};

/** Tipo de evento del historial: icono + color (mismo criterio que los tipos del calendario). */
export const timelineMeta: Record<TimelineKind, Meta & { color: StatusColor }> = {
  AI: { color: 'ai', icon: Sparkles, label: 'Consulta IA' },
  ATTENTION: { color: 'attention', icon: Headset, label: 'Atención' },
  EVALUATION: { color: 'learning', icon: ClipboardCheck, label: 'Evaluación' },
  RESOURCE: { color: 'intervention', icon: FileText, label: 'Recurso' },
  SEARCH: { color: 'practicing', icon: Search, label: 'Búsqueda' },
  TASK: { color: 'waiting', icon: PencilLine, label: 'Tarea' },
  VIDEO: { color: 'practicing', icon: CirclePlay, label: 'Video' },
};

export const modalityMeta: Record<Modality, Meta & { short: string }> = {
  REINFORCEMENT: { icon: BookOpen, label: 'Reforzamiento académico', short: 'Reforzamiento' },
  SCHOOL_SUPPORT: { icon: School, label: 'Acompañamiento escolar', short: 'Acompañamiento' },
};

export const reasonMeta: Record<RequestReason, Meta & { color: StatusColor }> = {
  AI_ESCALATION: { color: 'ai', icon: Sparkles, label: 'Escalado por IA' },
  EXPLICIT: { color: 'waiting', icon: Hand, label: 'Solicitud del alumno' },
};

/**
 * Etiqueta única de una solicitud en la cola (Atenciones, revisión 3): combina para la vista el
 * estado (espera / intervención) y el origen (alumno / IA) sin fusionarlos en los datos.
 */
export const queueLabelMeta: Record<RequestReason, Meta & { color: StatusColor }> = {
  AI_ESCALATION: { color: 'intervention', icon: CircleAlert, label: 'Requiere intervención · IA' },
  EXPLICIT: { color: 'waiting', icon: Hand, label: 'Solicitó ayuda' },
};

export const appointmentMeta: Record<AppointmentStatus, { color: StatusColor; label: string }> = {
  CANCELLED: { color: 'idle', label: 'Cancelada' },
  DONE: { color: 'learning', label: 'Realizada' },
  SCHEDULED: { color: 'practicing', label: 'Programada' },
};

/** Estado de una solicitud (y resultado si está cerrada). Distinto del estado de evaluación. */
export function requestStatusMeta(request: {
  outcome?: 'RESOLVED' | 'FOLLOW_UP';
  status: 'PENDING' | 'ACTIVE' | 'RESOLVED';
}): { color: StatusColor; label: string } {
  if (request.status === 'PENDING') return { color: 'waiting', label: 'Pendiente' };
  if (request.status === 'ACTIVE') return { color: 'attention', label: 'En atención' };
  return request.outcome === 'FOLLOW_UP'
    ? { color: 'practicing', label: 'Con seguimiento' }
    : { color: 'learning', label: 'Resuelta' };
}

export const evaluationStatusMeta: Record<
  'AI_GRADED' | 'REVIEW_REQUESTED' | 'TEACHER_CORRECTED',
  Meta & { color: StatusColor; short: string }
> = {
  AI_GRADED: { color: 'ai', icon: Sparkles, label: 'Calificada por IA', short: 'Por IA' },
  REVIEW_REQUESTED: {
    color: 'intervention',
    icon: CircleAlert,
    label: 'Revisión solicitada',
    short: 'En revisión',
  },
  TEACHER_CORRECTED: {
    color: 'practicing',
    icon: PencilLine,
    label: 'Corregida por docente',
    short: 'Corregida',
  },
};
