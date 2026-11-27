import type { CourseColor, CourseIcon } from '@/features/dashboard/mocks/studentCourses';

/** Portada 3D por materia (mismas portadas y colores que «Mis cursos» del alumno). */
const SUBJECTS: Record<string, { color: CourseColor; icon: CourseIcon }> = {
  'Ciencia y Tecnología': { color: 'green', icon: 'flask' },
  Comunicación: { color: 'red', icon: 'book' },
  Historia: { color: 'orange', icon: 'landmark' },
  Inglés: { color: 'blue', icon: 'globe' },
  Matemática: { color: 'brand', icon: 'sigma' },
};

export function subjectVisual(subject?: string): { color: CourseColor; icon: CourseIcon } {
  return (subject && SUBJECTS[subject]) || { color: 'brand', icon: 'book' };
}
