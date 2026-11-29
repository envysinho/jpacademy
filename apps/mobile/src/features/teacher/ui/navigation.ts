import type { AcademicStatus, Modality } from './portalContract';

/** Secciones del sidebar docente (claves de `roleNavigation.TEACHER`). */
export type TeacherSection =
  'home' | 'classroom' | 'students' | 'attention' | 'evaluations' | 'statistics';

export type AttentionsView = 'pending' | 'active' | 'scheduled' | 'history';
/** Filtros por estado del directorio (la modalidad se ve en el perfil, no filtra). */
export type StudentsFilter = 'all' | 'attention' | 'calm' | 'offline';
export type StudentsView = 'directory' | 'activity';
export type ProfileTab = 'summary' | 'activity' | 'tasks' | 'attention';
export type StatsView = 'overview' | 'academic' | 'subjects' | 'topics' | 'performance';
export type StatsPeriod = 'today' | 'week' | 'month' | 'current';
export type StatsModality = Modality | 'all';

/**
 * Parámetros con los que se abre una sección. Un identificador de detalle (`studentId`,
 * `requestId`, `appointmentId`, `evaluationId`, `statsView` ≠ overview) abre la pantalla de
 * detalle independiente; sin él, el listado del módulo.
 */
export type SectionParams = {
  appointmentId?: string;
  attentionsView?: AttentionsView;
  classroomId?: string;
  evaluationId?: string;
  modality?: StatsModality;
  period?: StatsPeriod;
  profileTab?: ProfileTab;
  requestId?: string;
  statsView?: StatsView;
  status?: AcademicStatus;
  studentId?: string;
  studentsFilter?: StudentsFilter;
  studentsView?: StudentsView;
};

export type NavigateOptions = {
  /** Sustituye la entrada actual en lugar de apilarla (p. ej. tomar atención desde el detalle). */
  replace?: boolean;
};

export type TeacherNavigate = (
  section: TeacherSection,
  params?: SectionParams,
  options?: NavigateOptions,
) => void;

export const sectionLabels: Record<TeacherSection, string> = {
  attention: 'Atenciones',
  classroom: 'Aula en vivo',
  evaluations: 'Evaluaciones',
  home: 'Inicio',
  statistics: 'Estadísticas',
  students: 'Estudiantes',
};

const attentionLabels: Record<AttentionsView, string> = {
  active: 'Volver a la atención activa',
  history: 'Volver al historial',
  pending: 'Volver a la cola',
  scheduled: 'Volver a Programadas',
};

const statsLabels: Record<StatsView, string> = {
  academic: 'Volver a Rendimiento académico',
  overview: 'Volver a Estadísticas',
  performance: 'Volver a Mi desempeño',
  subjects: 'Volver a Promedio por materia',
  topics: 'Volver a Temas con más solicitudes',
};

/** Texto de «Volver»: nombra la pantalla real de origen, no solo el módulo. */
export function backLabelFor(section: TeacherSection, params: SectionParams) {
  if (section === 'students') {
    if (params.studentId) return 'Volver al expediente';
    if (params.studentsView === 'activity') return 'Volver al historial de actividad';
  }
  if (section === 'attention') {
    if (params.requestId && params.attentionsView !== 'active') return 'Volver a la solicitud';
    if (params.appointmentId) return 'Volver a la asesoría';
    if (params.attentionsView) return attentionLabels[params.attentionsView];
  }
  if (section === 'evaluations' && params.evaluationId) return 'Volver a la evaluación';
  if (section === 'statistics' && params.statsView) return statsLabels[params.statsView];
  return `Volver a ${sectionLabels[section]}`;
}
