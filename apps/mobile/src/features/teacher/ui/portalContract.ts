/**
 * Contrato que consume la UI del portal docente (propuesta de Claude para Codex; ver
 * docs/PORTAL_DOCENTE.md §3). Al integrar, estos tipos se reexportan desde
 * `features/teacher/contracts.ts` (propiedad de Codex) sin cambiar las pantallas.
 *
 * Todo es **demo**: no hay telemetría real, ni chat, ni evidencias almacenadas. Ausencia de
 * datos = `undefined` (nunca `0`).
 */
import type { CourseColor, CourseIcon } from '@/features/dashboard/mocks/studentCourses';

export type Modality = 'REINFORCEMENT' | 'SCHOOL_SUPPORT';
export type Connection = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';

/** Estado académico actual (independiente de la conexión). Amplía `Activity` del MD. */
export type AcademicStatus =
  | 'LEARNING'
  | 'PRACTICING'
  | 'AI_ASSISTANCE'
  | 'WAITING_HELP'
  | 'NEEDS_INTERVENTION'
  | 'IN_ATTENTION'
  | 'IDLE';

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

export interface StudentSummary {
  /** Promedio /20 de evaluaciones de práctica; `undefined` = sin evaluaciones. */
  average?: number;
  activity?: CurrentActivity;
  attempts?: { max: number; used: number };
  classroomId: string;
  connection: Connection;
  /** Solo reforzamiento (0–100). En acompañamiento no aplica. */
  curricularProgress?: number;
  id: string;
  initials: string;
  lastActivityAt?: string;
  modality: Modality;
  name: string;
  seatId?: string;
  status: AcademicStatus;
  subject?: string;
  topic?: string;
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

export type StudentTaskStatus = 'PENDING' | 'SUBMITTED' | 'GRADED' | 'OVERDUE';

export interface StudentTaskRecord {
  attemptsUsed?: number;
  date: string;
  /** Nota de práctica /20 (no es calificación oficial del colegio). */
  grade?: number;
  id: string;
  /** Quién calificó: IA o corrección docente. */
  gradedBy?: 'AI' | 'TEACHER';
  status: StudentTaskStatus;
  subject: string;
  title: string;
}

/** Expediente: resumen + datos diferenciados por modalidad (datos de ejemplo). */
export interface StudentRecord extends StudentSummary {
  /** Solo reforzamiento. */
  courses?: CourseProgress[];
  /** Observaciones de ejemplo (no son diagnósticos). */
  observations: { difficulties: string[]; strengths: string[] };
  /** Solo acompañamiento escolar. */
  schoolTopics?: SchoolTopicRecord[];
  summary: string;
  tasks: StudentTaskRecord[];
}

export type TimelineKind =
  | 'SEARCH'
  | 'VIDEO'
  | 'RESOURCE'
  | 'TASK'
  | 'AI'
  | 'EVALUATION'
  | 'ATTENTION';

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

export interface HelpRequest {
  aiConversation: ChatLine[];
  createdAt: string;
  evidence: Evidence[];
  id: string;
  outcome?: AttentionOutcome;
  reason: RequestReason;
  /** Motivo en palabras del alumno o del asistente. */
  reasonText: string;
  resolvedAt?: string;
  startedAt?: string;
  status: RequestStatus;
  studentId: string;
  subject: string;
  summary?: string;
  task: { attempts?: { max: number; used: number }; statement: string; title: string };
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
  | { ok: true }
  | { ok: false; reason: 'ACTIVE_EXISTS' | 'NOT_PENDING' };

/** Lo que la UI necesita del estado demo compartido. */
export interface TeacherPortalApi {
  activeRequest?: HelpRequest;
  appointments: Appointment[];
  classrooms: Classroom[];
  finishActive(input: { outcome: AttentionOutcome; summary?: string }): void;
  loadState: LoadState;
  messages: Record<string, ChatLine[]>;
  /** Reloj demo (ISO). */
  now: string;
  reload(): void;
  requests: HelpRequest[];
  sendMessage(requestId: string, text: string): void;
  setAvailable(value: boolean): void;
  setStudentStatus(studentId: string, status: AcademicStatus): void;
  students: StudentRecord[];
  takeRequest(requestId: string): TakeRequestResult;
  teacher: { available: boolean; displayName: string; id: string };
  timeline: TimelineEvent[];
}
