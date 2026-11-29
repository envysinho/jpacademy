import type { Evaluation, Modality, TeacherPresence } from '../data/adminContract';

import type { AiPeriod } from './aiUsage';

/** Secciones del sidebar del administrador (claves de `roleNavigation.ADMIN`). */
export type AdminSection =
  'home' | 'students' | 'teachers' | 'attention' | 'evaluations' | 'statistics' | 'ai';

export type AdminStudentsFilter = 'all' | 'attention' | 'online' | 'offline';
/** `active` = disponibles o atendiendo. */
export type AdminTeachersFilter = 'all' | 'active' | TeacherPresence;
export type HomeView = 'overview' | 'alerts';
export type AdminAttentionsView = 'pending' | 'active' | 'scheduled' | 'history';
export type AdminEvaluationsFilter = 'ALL' | Evaluation['status'];
export type ModalityFilter = 'all' | Modality;
/** Docente para filtrar: id, todos o sin docente asignado. */
export type TeacherFilter = 'all' | 'none' | (string & {});
export type StudentFileTab = 'summary' | 'activity' | 'grades' | 'attention' | 'progress';
export type TeacherFileTab = 'summary' | 'students' | 'attention' | 'evaluations' | 'activity';
export type AdminStatsView = 'overview' | 'academic' | 'operations' | 'reinforcement' | 'school';
export type AdminStatsPeriod = 'today' | 'week' | 'month' | 'current';
export type AiView = 'summary' | 'distribution' | 'students' | 'teachers' | 'limits' | 'history';

/**
 * Parámetros con los que se abre una sección. Un identificador de detalle (`studentId`,
 * `teacherId`, `requestId`, `appointmentId`, `evaluationId`, `subject`, `aiStudentId`) abre la
 * pantalla de detalle; sin él, el listado o la vista general del módulo.
 */
export type AdminParams = {
  aiPeriod?: AiPeriod;
  aiStudentId?: string;
  aiView?: AiView;
  appointmentId?: string;
  attentionsView?: AdminAttentionsView;
  evaluationId?: string;
  evaluationsFilter?: AdminEvaluationsFilter;
  homeView?: HomeView;
  modality?: ModalityFilter;
  period?: AdminStatsPeriod;
  requestId?: string;
  statsView?: AdminStatsView;
  studentFileTab?: StudentFileTab;
  studentId?: string;
  studentsFilter?: AdminStudentsFilter;
  subject?: string;
  teacherFileTab?: TeacherFileTab;
  teacherFilter?: TeacherFilter;
  teacherId?: string;
  teachersFilter?: AdminTeachersFilter;
};

export type AdminNavigate = (section: AdminSection, params?: AdminParams) => void;

export const adminSectionLabels: Record<AdminSection, string> = {
  ai: 'Uso de IA y tokens',
  attention: 'Atenciones',
  evaluations: 'Evaluaciones',
  home: 'Inicio',
  statistics: 'Estadísticas',
  students: 'Estudiantes',
  teachers: 'Docentes',
};

const attentionLabels: Record<AdminAttentionsView, string> = {
  active: 'Volver a En atención',
  history: 'Volver al historial',
  pending: 'Volver a En espera',
  scheduled: 'Volver a Programadas',
};

const statsLabels: Record<AdminStatsView, string> = {
  academic: 'Volver a Rendimiento académico',
  operations: 'Volver a Operación docente',
  overview: 'Volver a Estadísticas',
  reinforcement: 'Volver a Reforzamiento',
  school: 'Volver a Acompañamiento escolar',
};

const aiLabels: Record<AiView, string> = {
  distribution: 'Volver a Distribución',
  history: 'Volver al historial de consumo',
  limits: 'Volver a Límites y alertas',
  students: 'Volver a Consumo por estudiante',
  summary: 'Volver a Uso de IA',
  teachers: 'Volver a Consumo por docente',
};

/** Texto de «Volver»: nombra la pantalla real de origen, no solo el módulo. */
export function adminBackLabel(section: AdminSection, params: AdminParams) {
  if (section === 'home' && params.homeView === 'alerts') return 'Volver a Alertas';
  if (section === 'students' && params.studentId) return 'Volver al expediente del estudiante';
  if (section === 'teachers' && params.teacherId) return 'Volver al expediente del docente';
  if (section === 'attention') {
    if (params.requestId) return 'Volver a la solicitud';
    if (params.appointmentId) return 'Volver a la asesoría';
    if (params.attentionsView) return attentionLabels[params.attentionsView];
  }
  if (section === 'evaluations' && params.evaluationId) return 'Volver a la evaluación';
  if (section === 'statistics') {
    if (params.subject) return `Volver a ${params.subject}`;
    if (params.statsView) return statsLabels[params.statsView];
  }
  if (section === 'ai') {
    if (params.aiStudentId) return 'Volver al consumo del estudiante';
    if (params.aiView) return aiLabels[params.aiView];
  }
  return `Volver a ${adminSectionLabels[section]}`;
}
