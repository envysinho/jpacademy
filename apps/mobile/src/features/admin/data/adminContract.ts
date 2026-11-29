/**
 * Modelo de vista del panel de administrador (Fase 1: estructura visual con datos simulados).
 *
 * Reutiliza los tipos de presentación del portal docente (`StudentRecord`, `HelpRequest`,
 * `Appointment`, `TimelineEvent`) y el contrato de dominio `Evaluation` de `@academy/shared`,
 * y añade lo que solo existe con alcance global: docentes, asignación alumno → docente y
 * eventos de consumo de IA.
 *
 * Es un **puerto**: cuando exista backend, un adaptador HTTP entregará este mismo objeto sin
 * que las pantallas cambien. No hay endpoints inventados ni reglas de negocio nuevas: el
 * administrador solo **supervisa** (sin tomar atenciones, reasignar ni corregir notas; ver
 * docs/PORTAL_ADMIN.md §6, decisiones pendientes).
 *
 * Ausencia de datos = `undefined` (nunca `0`).
 */
import type { Evaluation, Modality } from '@academy/shared';

import type {
  Appointment,
  HelpRequest,
  LoadState,
  StudentRecord,
  TimelineEvent,
} from '@/features/teacher/ui/portalContract';

export type { Evaluation, Modality };

/** Presencia del docente en la plataforma (dimensión operativa, no evaluativa). */
export type TeacherPresence = 'AVAILABLE' | 'ATTENDING' | 'IDLE' | 'OFFLINE';

export interface AdminTeacher {
  id: string;
  initials: string;
  /** Última acción registrada en la plataforma. */
  lastActivityAt?: string;
  /** Modalidades de sus estudiantes asignados (derivado). */
  modalities: Modality[];
  name: string;
  presence: TeacherPresence;
  /** Materias que acompaña (dato de presentación). */
  subjects: string[];
}

/** Estudiante con alcance global: añade el docente asignado (puede no tenerlo). */
export interface AdminStudent extends StudentRecord {
  teacherId?: string;
}

/** Asesoría con el docente que la acordó. */
export interface AdminAppointment extends Appointment {
  teacherId?: string;
}

/** Actividad del docente dentro de la plataforma (derivada de solicitudes y revisiones). */
export type TeacherActivityKind = 'SESSION' | 'ATTENTION_START' | 'ATTENTION_END' | 'REVIEW';

export interface TeacherActivityEvent {
  at: string;
  detail?: string;
  id: string;
  kind: TeacherActivityKind;
  studentId?: string;
  teacherId: string;
  title: string;
}

// ── Inteligencia artificial ──────────────────────────────────────────────────

/** Funcionalidad que generó el consumo (categorías iniciales de la especificación §9.2). */
export type AiFeature =
  'ASSISTANT' | 'TASK_ANALYSIS' | 'EXERCISE_GENERATION' | 'AI_GRADING' | 'OTHER';

/** Tipo de interacción (independiente de la funcionalidad). */
export type AiInteraction = 'CONVERSATION' | 'IMAGE' | 'GENERATION' | 'EVALUATION';

/**
 * Estado del registro:
 * - `RECORDED`: tokens registrados por la plataforma.
 * - `ESTIMATED`: el proveedor no devolvió el conteo y la plataforma lo estimó (se indica).
 * - `FAILED`: la solicitud falló; se registra sin tokens de salida.
 */
export type AiEventStatus = 'RECORDED' | 'ESTIMATED' | 'FAILED';

/**
 * Tarifa configurada por modelo y periodo (USD por millón de tokens). Las cifras de la demo son
 * **ficticias**: el proveedor y los modelos reales están pendientes de definir.
 */
export interface AiModelRate {
  currency: 'USD';
  description: string;
  id: string;
  inputPerMillion: number;
  label: string;
  outputPerMillion: number;
  /** Desde cuándo rige la tarifa (ISO). */
  validFrom: string;
}

/** Un evento de consumo real (cada evento se atribuye a un único contexto: no se duplica). */
export interface AiUsageEvent {
  at: string;
  feature: AiFeature;
  id: string;
  inputTokens: number;
  interaction: AiInteraction;
  modelId: string;
  outputTokens: number;
  status: AiEventStatus;
  /** Estudiante al que se atribuye; sin él, consumo de sistema. */
  studentId?: string;
}

/** Presupuesto de referencia: solo informa; no bloquea el uso (política pendiente). */
export interface AiBudget {
  currency: 'USD';
  monthlyLimit: number;
  /** Porcentajes del presupuesto que generan aviso. */
  thresholds: number[];
}

export type AiAlertLevel = 'info' | 'warning' | 'critical';

export interface AiAlert {
  at: string;
  detail: string;
  id: string;
  kind: 'THRESHOLD' | 'SPIKE';
  level: AiAlertLevel;
  studentId?: string;
  title: string;
}

/** Datos del módulo «Uso de IA y tokens». */
export interface AiUsageData {
  alerts: AiAlert[];
  budget: AiBudget;
  events: AiUsageEvent[];
  models: AiModelRate[];
  /** Conciliación con el proveedor: no disponible en la demo (`undefined`). */
  provider: { billedCost?: number; reportedTokens?: number };
}

/** Lo que el panel de administrador necesita del estado demo. Solo lectura. */
export interface AdminPortalApi {
  appointments: AdminAppointment[];
  ai: AiUsageData;
  evaluations: Evaluation[];
  loadState: LoadState;
  /** Reloj demo (ISO, hora de la academia). */
  now: string;
  requests: HelpRequest[];
  students: AdminStudent[];
  teacherActivity: TeacherActivityEvent[];
  teachers: AdminTeacher[];
  timeline: TimelineEvent[];
}
