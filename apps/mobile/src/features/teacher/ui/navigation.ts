import type { AcademicStatus, Modality } from './portalContract';

/** Secciones del sidebar docente (claves de `roleNavigation.TEACHER`). */
export type TeacherSection =
  | 'home'
  | 'classroom'
  | 'students'
  | 'attentions'
  | 'evaluations'
  | 'statistics';

export type AttentionsView = 'pending' | 'active' | 'scheduled' | 'history';
export type StudentsFilter = 'all' | 'attention' | 'offline';
export type ProfileTab = 'summary' | 'activity' | 'tasks' | 'attentions';

/** Parámetros con los que se abre una sección desde otra (contexto de navegación). */
export type SectionParams = {
  attentionsView?: AttentionsView;
  classroomId?: string;
  modality?: Modality | 'all';
  profileTab?: ProfileTab;
  requestId?: string;
  status?: AcademicStatus;
  studentId?: string;
  studentsFilter?: StudentsFilter;
};

export type TeacherNavigate = (section: TeacherSection, params?: SectionParams) => void;

export const sectionLabels: Record<TeacherSection, string> = {
  attentions: 'Atenciones',
  classroom: 'Aula en vivo',
  evaluations: 'Evaluaciones',
  home: 'Inicio',
  statistics: 'Estadísticas',
  students: 'Estudiantes',
};
