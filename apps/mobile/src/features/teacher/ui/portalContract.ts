/**
 * Modelo de vista del portal docente (UI de Claude). Compone los contratos de dominio de
 * `@academy/shared` (`teacherPortal.ts`, propiedad de Codex) con datos de **presentación**:
 * plano del aula, detalle de solicitudes, historial académico, asesorías y chat demo.
 *
 * - Fuente de verdad del dominio (alumnado, solicitudes, evaluaciones): el store de Codex
 *   (`TeacherPortalSessionProvider`). La regla de atención única vive en su servicio.
 * - El estado académico que ve el docente se **deriva**: solicitud activa → «En atención»,
 *   pendiente → «Esperando ayuda» / «Requiere intervención» (si la escaló la IA); si no,
 *   la actividad del contrato.
 *
 * Todo es demo. Ausencia de datos = `undefined` (nunca `0`).
 */
import type { Connection, Evaluation, Modality, TeacherPortalSnapshot } from '@academy/shared';

import type { CourseColor, CourseIcon } from '@/features/dashboard/mocks/studentCourses';

export type { Connection, Evaluation, Modality };

/** Actividad del contrato compartido (`StudentSummary.activity`). */
export type DomainActivity = TeacherPortalSnapshot['students'][number]['activity'];

/** Estado académico que muestra la UI (independiente de la conexión). */
export type AcademicStatus =
  | 'LEARNING'
  | 'PRACTICING'
  | 'AI_ASSISTANCE'
  | 'WAITING_HELP'
  | 'NEEDS_INTERVENTION'
  | 'IN_ATTENTION'
  | 'IDLE';

/** Estados que provienen de la actividad (los demás se derivan de las solicitudes). */
export type SimulableStatus = Extract<
  AcademicStatus,
  'LEARNING' | 'PRACTICING' | 'AI_ASSISTANCE' | 'IDLE'
>;

export type ActivityKind = 'VIDEO' | 'RESOURCE' | 'SEARCH' | 'EXERCISE' | 'AI_CHAT';

/** Carpeta con dos posiciones individuales. `row`/`col` = posición en el plano (desde 0). */
export interface Desk {
  col: number;
  id: string;
  label: string;
  row: number;
  /** Izquierda y derecha. */
  seatIds: [string, string];
}

export interface Classroom {
  /** Columnas del plano (configurable por datos). */
  columns: number;
  desks: Desk[];
  id: string;
  name: string;
}

export interface CurrentActivity {
  kind: ActivityKind;
  label: string;
  /** Solo para `VIDEO`, de 0 a 100. */
  videoProgress?: number;
}

export interface CourseProgress {
  average?: number;
  color: CourseColor;
  icon: CourseIcon;
  id: string;
  progress: number;
  title: string;
  unitLabel?: string;
}

export interface SchoolTopicRecord {
  lastAt: string;
  sessions: number;
  subject: string;
  topic: string;
}

/** Tarea sin calificar (las calificadas son `Evaluation` del contrato compartido). */
export interface PendingTask {
  attemptsUsed?: number;
  date: string;
  id: string;
  status: 'PENDING' | 'SUBMITTED';
  subject: string;
  title: string;
}

/** Datos de presentación por alumno (fixtures; no forman parte del contrato de dominio). */
export interface StudentProfile {
  activity?: CurrentActivity;
  attempts?: { max: number; used: number };
  /** Solo reforzamiento. */
  courses?: CourseProgress[];
  initials: string;
  /** Observaciones de ejemplo (no son diagnósticos). */
  observations: { difficulties: string[]; strengths: string[] };
  pendingTasks: PendingTask[];
  /** Solo acompañamiento escolar. */
  schoolTopics?: SchoolTopicRecord[];
  subject?: string;
  summary: string;
}

/** Alumno tal como lo muestra la UI: contrato + perfil + estado derivado. */
export interface StudentRecord extends StudentProfile {
  average?: number;
  classroomId: string;
  connection: Connection;
  /** Solo reforzamiento (0–100). */
  curricularProgress?: number;
  id: string;
  lastActivityAt?: string;
  modality: Modality;
  name: string;
  seatId?: string;
  status: AcademicStatus;
  topic?: string;
}

export type TimelineKind =
  'SEARCH' | 'VIDEO' | 'RESOURCE' | 'TASK' | 'AI' | 'EVALUATION' | 'ATTENTION';

/** Evento del historial académico (solo actividad dentro de la aplicación). */
export interface TimelineEvent {
  at: string;
  detail?: string;
  id: string;
  kind: TimelineKind;
  studentId: string;
  title: string;
}

export type RequestStatus = 'PENDING' | 'ACTIVE' | 'RESOLVED';
/** Solicitud explícita del alumno o escalamiento del asistente IA. */
export type RequestReason = 'EXPLICIT' | 'AI_ESCALATION';
export type AttentionOutcome = 'RESOLVED' | 'FOLLOW_UP';

export interface Evidence {
  id: string;
  kind: 'PHOTO' | 'PDF';
  name: string;
}

export interface ChatLine {
  at: string;
  from: 'student' | 'ai' | 'teacher' | 'system';
  id: string;
  text: string;
}

/** Detalle de presentación de una solicitud (fixtures). */
export interface RequestDetail {
  aiConversation: ChatLine[];
  evidence: Evidence[];
  reasonKind: RequestReason;
  subject: string;
  task: { attempts?: { max: number; used: number }; statement: string; title: string };
}

/** Solicitud tal como la muestra la UI: contrato + detalle + resultado local. */
export interface HelpRequest extends RequestDetail {
  createdAt: string;
  id: string;
  outcome?: AttentionOutcome;
  /** Motivo en palabras del alumno o del asistente (`HelpRequest.reason` del contrato). */
  reasonText: string;
  resolvedAt?: string;
  startedAt?: string;
  status: RequestStatus;
  studentId: string;
  /** `resolutionSummary` del contrato. */
  summary?: string;
  teacherId?: string;
  topic: string;
}

export type AppointmentStatus = 'SCHEDULED' | 'DONE' | 'CANCELLED';

/** Asesoría acordada (dentro de Atenciones; no hay agenda independiente). */
export interface Appointment {
  durationMin: number;
  id: string;
  note?: string;
  startsAt: string;
  status: AppointmentStatus;
  studentId: string;
  subject: string;
  topic: string;
}

export type LoadState = 'loading' | 'ready' | 'error';

export type TakeRequestResult =
  { ok: true } | { ok: false; reason: 'ACTIVE_EXISTS' | 'NOT_PENDING' | 'FAILED' };

/** Lo que la UI necesita del estado demo compartido. */
export interface TeacherPortalApi {
  activeRequest?: HelpRequest;
  appointments: Appointment[];
  classrooms: Classroom[];
  evaluations: Evaluation[];
  /** Cierra la atención activa en el store de Codex (libera el cupo). */
  finishActive(input: { outcome: AttentionOutcome; summary?: string }): Promise<boolean>;
  loadState: LoadState;
  messages: Record<string, ChatLine[]>;
  /** Reloj demo (ISO). */
  now: string;
  requests: HelpRequest[];
  sendMessage(requestId: string, text: string): void;
  setAvailable(value: boolean): void;
  /** Simula la actividad (control demo del aula); no cambia solicitudes. */
  setStudentActivity(studentId: string, status: SimulableStatus): void;
  students: StudentRecord[];
  /** Toma una solicitud; la regla de atención única la aplica el servicio de Codex. */
  takeRequest(requestId: string): Promise<TakeRequestResult>;
  teacher: { available: boolean; displayName: string; id: string };
  timeline: TimelineEvent[];
}
