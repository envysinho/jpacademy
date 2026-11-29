/**
 * Semilla demo del portal docente (datos ficticios; ningún dato corresponde a menores reales).
 *
 * - `teacherDemoSnapshot`: estado de dominio con la forma de `@academy/shared`
 *   (`TeacherPortalSnapshot`). Lo carga el servicio local de Codex
 *   (`data/mockTeacherPortalService.ts`), que es la única fuente de verdad del portal.
 * - El resto (aulas, perfiles, detalle de solicitudes, historial y asesorías) son datos de
 *   presentación que la UI combina por id. Ver docs/PORTAL_DOCENTE.md §3.
 */
import type { Evaluation, StudentSummary, TeacherPortalSnapshot } from '@academy/shared';

import type {
  AcademicStatus,
  ActivityKind,
  Appointment,
  AttentionOutcome,
  ChatLine,
  Classroom,
  Connection,
  Desk,
  HelpRequest,
  Modality,
  PendingTask,
  RequestDetail,
  StudentProfile,
  TimelineEvent,
  TimelineKind,
} from '../ui/portalContract';
import { subjectVisual } from '../components/subjectVisuals';
import { toAcademyIso } from '../ui/time';

/**
 * Reloj demo: viernes 27 de noviembre de 2026, 09:30 en la academia (14:30 UTC), alineado con
 * las horas fijas que usa el servicio local al tomar una atención.
 */
export const DEMO_NOW = '2026-11-27T09:30:00-05:00';
const NOW_MS = Date.parse(DEMO_NOW);
/** Fecha ISO de hace `minutes` minutos respecto al reloj demo. */
const ago = (minutes: number) => toAcademyIso(NOW_MS - minutes * 60_000);

function grid(prefix: string, columns: number, rows: number): Desk[] {
  return Array.from({ length: columns * rows }, (_, index) => {
    const number = index + 1;
    return {
      col: index % columns,
      id: `${prefix}-${number}`,
      label: `Carpeta ${number}`,
      row: Math.floor(index / columns),
      seatIds: [`${prefix}-${number}L`, `${prefix}-${number}R`],
    };
  });
}

export const classroomsSeed: Classroom[] = [
  { columns: 3, desks: grid('A', 3, 3), id: 'room-a', name: 'Aula A' },
  { columns: 3, desks: grid('B', 3, 2), id: 'room-b', name: 'Aula B' },
];

const SUBJECT_VISUAL = (subject: string) => subjectVisual(subject);

type Seed = {
  activity?: [ActivityKind, string, number?];
  attempts?: [number, number];
  average?: number;
  connection?: Connection;
  id: string;
  minutesAgo?: number;
  modality: Modality;
  name: string;
  progress?: number;
  room: 'A' | 'B';
  seat: string;
  status: AcademicStatus;
  subject?: string;
  topic?: string;
};

const R: Modality = 'REINFORCEMENT';
const S: Modality = 'SCHOOL_SUPPORT';

const seeds: Seed[] = [
  {
    activity: ['VIDEO', 'Video: Fracciones equivalentes', 64],
    average: 15.5,
    id: 's01',
    minutesAgo: 1,
    modality: R,
    name: 'Lucía Montes',
    progress: 58,
    room: 'A',
    seat: '1L',
    status: 'LEARNING',
    subject: 'Matemática',
    topic: 'Fracciones equivalentes',
  },
  {
    activity: ['EXERCISE', 'Tarea del colegio: ecuaciones'],
    attempts: [2, 3],
    average: 12,
    id: 's02',
    minutesAgo: 12,
    modality: S,
    name: 'Mateo Ramírez',
    room: 'A',
    seat: '1R',
    status: 'WAITING_HELP',
    subject: 'Matemática',
    topic: 'Ecuaciones de primer grado',
  },
  {
    activity: ['EXERCISE', 'Práctica: textos narrativos'],
    attempts: [1, 3],
    average: 17,
    id: 's03',
    minutesAgo: 2,
    modality: R,
    name: 'Valentina Cruz',
    progress: 72,
    room: 'A',
    seat: '2L',
    status: 'PRACTICING',
    subject: 'Comunicación',
    topic: 'Comprensión lectora inferencial',
  },
  {
    activity: ['EXERCISE', 'Práctica: regla de tres inversa'],
    attempts: [3, 3],
    average: 9.5,
    id: 's04',
    minutesAgo: 7,
    modality: R,
    name: 'Thiago Paredes',
    progress: 34,
    room: 'A',
    seat: '2R',
    status: 'NEEDS_INTERVENTION',
    subject: 'Matemática',
    topic: 'Proporcionalidad',
  },
  {
    activity: ['AI_CHAT', 'Conversando con el asistente IA'],
    id: 's05',
    minutesAgo: 1,
    modality: S,
    name: 'Camila Huamán',
    room: 'A',
    seat: '3R',
    status: 'AI_ASSISTANCE',
    subject: 'Ciencia y Tecnología',
    topic: 'Célula animal y vegetal',
  },
  {
    average: 14,
    connection: 'OFFLINE',
    id: 's06',
    minutesAgo: 48,
    modality: R,
    name: 'Diego Salazar',
    progress: 41,
    room: 'A',
    seat: '4L',
    status: 'IDLE',
    subject: 'Inglés',
    topic: 'Present simple',
  },
  {
    activity: ['RESOURCE', 'Recurso: guía de ecosistemas (PDF)'],
    average: 16,
    id: 's07',
    minutesAgo: 3,
    modality: R,
    name: 'Sofía Quispe',
    progress: 66,
    room: 'A',
    seat: '4R',
    status: 'LEARNING',
    subject: 'Ciencia y Tecnología',
    topic: 'Ecosistemas',
  },
  {
    activity: ['SEARCH', 'Búsqueda: cultura Paracas'],
    id: 's08',
    minutesAgo: 2,
    modality: S,
    name: 'Gael Torres',
    room: 'A',
    seat: '5L',
    status: 'LEARNING',
    subject: 'Historia',
    topic: 'Culturas preincaicas',
  },
  {
    activity: ['EXERCISE', 'Práctica: potencias'],
    attempts: [1, 3],
    average: 13.5,
    id: 's09',
    minutesAgo: 4,
    modality: R,
    name: 'Isabella Ramos',
    progress: 49,
    room: 'A',
    seat: '5R',
    status: 'PRACTICING',
    subject: 'Matemática',
    topic: 'Potenciación',
  },
  {
    average: 11,
    connection: 'UNKNOWN',
    id: 's10',
    minutesAgo: 15,
    modality: R,
    name: 'Joaquín Vega',
    progress: 27,
    room: 'A',
    seat: '6L',
    status: 'IDLE',
    subject: 'Comunicación',
    topic: 'Signos de puntuación',
  },
  {
    activity: ['EXERCISE', 'Tarea del colegio: past simple'],
    attempts: [1, 3],
    average: 15,
    id: 's11',
    minutesAgo: 3,
    modality: S,
    name: 'Emilia Castro',
    room: 'A',
    seat: '7L',
    status: 'WAITING_HELP',
    subject: 'Inglés',
    topic: 'Past simple',
  },
  {
    activity: ['VIDEO', 'Video: Suma de fracciones', 22],
    average: 14.5,
    id: 's12',
    minutesAgo: 1,
    modality: R,
    name: 'Santiago Flores',
    progress: 52,
    room: 'A',
    seat: '7R',
    status: 'LEARNING',
    subject: 'Matemática',
    topic: 'Fracciones',
  },
  {
    activity: ['AI_CHAT', 'Conversando con el asistente IA'],
    average: 18,
    id: 's13',
    minutesAgo: 1,
    modality: R,
    name: 'Renata Silva',
    progress: 81,
    room: 'A',
    seat: '8L',
    status: 'AI_ASSISTANCE',
    subject: 'Comunicación',
    topic: 'Uso de la tilde',
  },
  {
    connection: 'OFFLINE',
    id: 's14',
    minutesAgo: 2 * 24 * 60,
    modality: S,
    name: 'Adrián Chávez',
    room: 'A',
    seat: '8R',
    status: 'IDLE',
    subject: 'Matemática',
  },
  {
    activity: ['EXERCISE', 'Práctica: vocabulario de rutinas'],
    attempts: [2, 3],
    average: 16.5,
    id: 's15',
    minutesAgo: 2,
    modality: R,
    name: 'Mía Vargas',
    progress: 63,
    room: 'A',
    seat: '9L',
    status: 'PRACTICING',
    subject: 'Inglés',
    topic: 'Vocabulario: rutinas',
  },
  {
    activity: ['VIDEO', 'Video: El Virreinato', 80],
    average: 13,
    id: 's16',
    minutesAgo: 1,
    modality: R,
    name: 'Bruno Medina',
    progress: 45,
    room: 'B',
    seat: '1L',
    status: 'LEARNING',
    subject: 'Historia',
    topic: 'El Virreinato',
  },
  {
    activity: ['EXERCISE', 'Tarea del colegio: fracciones mixtas'],
    attempts: [3, 3],
    average: 10,
    id: 's17',
    minutesAgo: 18,
    modality: S,
    name: 'Antonella Ríos',
    room: 'B',
    seat: '2L',
    status: 'NEEDS_INTERVENTION',
    subject: 'Matemática',
    topic: 'Fracciones mixtas',
  },
  {
    activity: ['EXERCISE', 'Práctica: estados de la materia'],
    attempts: [1, 3],
    average: 15,
    id: 's18',
    minutesAgo: 5,
    modality: R,
    name: 'Sebastián León',
    progress: 60,
    room: 'B',
    seat: '2R',
    status: 'PRACTICING',
    subject: 'Ciencia y Tecnología',
    topic: 'Estados de la materia',
  },
  {
    connection: 'OFFLINE',
    id: 's19',
    minutesAgo: 26 * 60,
    modality: S,
    name: 'Luciana Ortiz',
    room: 'B',
    seat: '4L',
    status: 'IDLE',
    subject: 'Comunicación',
  },
  {
    activity: ['AI_CHAT', 'Conversando con el asistente IA'],
    average: 12.5,
    id: 's20',
    minutesAgo: 2,
    modality: R,
    name: 'Nicolás Herrera',
    progress: 38,
    room: 'B',
    seat: '5R',
    status: 'AI_ASSISTANCE',
    subject: 'Matemática',
    topic: 'Ecuaciones lineales',
  },
  {
    activity: ['SEARCH', 'Búsqueda: el texto argumentativo'],
    id: 's21',
    minutesAgo: 6,
    modality: S,
    name: 'Ximena Cárdenas',
    room: 'B',
    seat: '6L',
    status: 'LEARNING',
    subject: 'Comunicación',
    topic: 'Texto argumentativo',
  },
];

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** Cursos de ejemplo de reforzamiento: la materia actual y dos más. */
function coursesFor(seed: Seed): StudentProfile['courses'] {
  const subjects = [
    seed.subject ?? 'Matemática',
    ...['Comunicación', 'Matemática', 'Inglés'].filter((item) => item !== seed.subject),
  ].slice(0, 3);
  const base = seed.progress ?? 30;
  return subjects.map((subject, index) => ({
    average:
      index === 2 ? undefined : seed.average === undefined ? undefined : seed.average + index,
    ...SUBJECT_VISUAL(subject),
    id: `${seed.id}-c${index}`,
    progress: Math.max(0, Math.min(100, base - index * 17)),
    title: subject,
    unitLabel: index === 0 ? `Unidad 3 · ${seed.topic ?? 'Repaso'}` : `Unidad ${2 - index + 2}`,
  }));
}

function pendingTasksFor(seed: Seed): PendingTask[] {
  const subject = seed.subject ?? 'Matemática';
  const tasks: PendingTask[] = [
    {
      attemptsUsed: seed.attempts?.[0],
      date: ago(60),
      id: `${seed.id}-t1`,
      status: 'PENDING',
      subject,
      title:
        seed.modality === R
          ? `Práctica: ${seed.topic ?? subject}`
          : `Tarea del colegio de ${subject}`,
    },
  ];
  if (seed.average === undefined) {
    tasks.push({
      date: ago(2 * 24 * 60),
      id: `${seed.id}-t2`,
      status: 'SUBMITTED',
      subject,
      title: `Ejercicios de ${subject}`,
    });
  }
  return tasks;
}

/** Alumnos con revisión docente solicitada (casos que requieren intervención). */
const REVIEW_REQUESTED = new Set(['s04', 's10', 's17']);

const clampGrade = (value: number) => Math.max(0, Math.min(20, value));

/** Dos evaluaciones de práctica por alumno con notas; la media coincide con su promedio. */
function evaluationsFor(seed: Seed): Evaluation[] {
  if (seed.average === undefined) return [];
  const subject = seed.subject ?? 'Matemática';
  const topic = seed.topic ?? 'Repaso';
  const isSchool = seed.modality === S;
  const recent = clampGrade(seed.average + 1);
  const older = clampGrade(seed.average - 1);
  const corrected = seed.id === 's04';
  return [
    {
      aiFeedback:
        recent >= 14
          ? 'Procedimiento correcto y ordenado; justifica mejor el último paso.'
          : 'Identifica el planteamiento, pero hay errores en la resolución. Revisa los signos.',
      aiGrade: recent,
      attemptCount: Math.max(1, seed.attempts?.[0] ?? 1),
      corrections: [],
      effectiveGrade: recent,
      evidenceLabel: `${isSchool ? 'Foto de la tarea' : 'Hoja de resolución'} · evidencia simulada`,
      id: `ev-${seed.id}-1`,
      status: REVIEW_REQUESTED.has(seed.id) ? 'REVIEW_REQUESTED' : 'AI_GRADED',
      studentId: seed.id,
      submittedAt: ago(26 * 60),
      taskId: `${seed.id}-task-1`,
      title: isSchool ? `Práctica de apoyo: ${topic}` : `Evaluación: ${topic}`,
      topic: `${subject} · ${topic}`,
    },
    {
      aiFeedback: 'Resuelve la mayoría de los ejercicios; repasa los casos con más pasos.',
      aiGrade: corrected ? older - 1 : older,
      attemptCount: 2,
      corrections: corrected
        ? [
            {
              at: ago(3 * 24 * 60 - 30),
              grade: older,
              reason: 'Se acreditó el procedimiento mostrado en la evidencia.',
              teacherId: 'demo-teacher',
            },
          ]
        : [],
      effectiveGrade: older,
      evidenceLabel: 'Ejercicios resueltos · evidencia simulada',
      id: `ev-${seed.id}-2`,
      status: corrected ? 'TEACHER_CORRECTED' : 'AI_GRADED',
      studentId: seed.id,
      submittedAt: ago(3 * 24 * 60),
      taskId: `${seed.id}-task-2`,
      title: isSchool ? 'Práctica de refuerzo' : 'Práctica: repaso de unidad',
      topic: `${subject} · Repaso`,
    },
  ];
}

const OBSERVATIONS: Record<string, StudentProfile['observations']> = {
  s02: {
    difficulties: ['Despejar la incógnita cuando aparece en ambos miembros (3 tareas de ejemplo).'],
    strengths: ['Plantea bien la ecuación a partir del enunciado.'],
  },
  s04: {
    difficulties: ['Proporcionalidad inversa: 3 intentos sin acierto en la práctica actual.'],
    strengths: ['Constancia: estudia 4 de 5 días en la semana de ejemplo.'],
  },
  s17: {
    difficulties: ['Conversión de fracción mixta a impropia (intentos agotados en la tarea).'],
    strengths: ['Pide ayuda al asistente antes de entregar.'],
  },
};

/** Actividad del contrato: lo que hace el alumno (la ayuda se deriva de sus solicitudes). */
function domainActivity(seed: Seed): StudentSummary['activity'] {
  switch (seed.status) {
    case 'LEARNING':
    case 'PRACTICING':
    case 'AI_ASSISTANCE':
    case 'IDLE':
      return seed.status;
    default:
      return seed.activity?.[0] === 'AI_CHAT' ? 'AI_ASSISTANCE' : 'PRACTICING';
  }
}

const evaluationsSeed: Evaluation[] = seeds.flatMap(evaluationsFor);

function averageOf(studentId: string) {
  const grades = evaluationsSeed
    .filter((item) => item.studentId === studentId && item.effectiveGrade !== undefined)
    .map((item) => item.effectiveGrade ?? 0);
  return grades.length ? grades.reduce((sum, value) => sum + value, 0) / grades.length : undefined;
}

const studentsDomain: StudentSummary[] = seeds.map((seed) => ({
  activity: domainActivity(seed),
  average: averageOf(seed.id),
  classroomId: seed.room === 'A' ? 'room-a' : 'room-b',
  connection: seed.connection ?? 'ONLINE',
  curricularProgress: seed.modality === R ? seed.progress : undefined,
  id: seed.id,
  lastActivityAt: seed.minutesAgo === undefined ? undefined : ago(seed.minutesAgo),
  modality: seed.modality,
  name: seed.name,
  seatId: `${seed.room}-${seed.seat}`,
  topic: seed.topic,
}));

export const studentProfilesSeed: Record<string, StudentProfile> = Object.fromEntries(
  seeds.map((seed): [string, StudentProfile] => [
    seed.id,
    {
      activity: seed.activity && {
        kind: seed.activity[0],
        label: seed.activity[1],
        videoProgress: seed.activity[2],
      },
      attempts: seed.attempts && { max: seed.attempts[1], used: seed.attempts[0] },
      courses: seed.modality === R ? coursesFor(seed) : undefined,
      initials: initialsOf(seed.name),
      observations: OBSERVATIONS[seed.id] ?? {
        difficulties:
          seed.average !== undefined && seed.average < 13
            ? [
                `Resultados por debajo de 13 en ${seed.subject ?? 'la materia actual'} (datos de ejemplo).`,
              ]
            : [],
        strengths:
          seed.average !== undefined && seed.average >= 15
            ? [`Buen desempeño sostenido en ${seed.subject ?? 'sus prácticas'}.`]
            : [],
      },
      pendingTasks: pendingTasksFor(seed),
      schoolTopics:
        seed.modality === S
          ? [
              ...(seed.topic
                ? [
                    {
                      lastAt: ago(seed.minutesAgo ?? 30),
                      sessions: 3,
                      subject: seed.subject ?? '',
                      topic: seed.topic,
                    },
                  ]
                : []),
              {
                lastAt: ago(2 * 24 * 60),
                sessions: 2,
                subject: 'Comunicación',
                topic: 'Comprensión de textos',
              },
              {
                lastAt: ago(5 * 24 * 60),
                sessions: 1,
                subject: 'Matemática',
                topic: 'Operaciones combinadas',
              },
            ]
          : undefined,
      subject: seed.subject,
      summary:
        seed.modality === R
          ? `Ruta de reforzamiento en ${seed.subject ?? 'curso'}: avance del ${seed.progress ?? 0} % del curso actual.`
          : 'Acompañamiento escolar: trae tareas del colegio y practica los temas consultados.',
    },
  ]),
);

const event = (
  studentId: string,
  minutesAgo: number,
  kind: TimelineKind,
  title: string,
  detail?: string,
): TimelineEvent => ({
  at: ago(minutesAgo),
  detail,
  id: `ev-${studentId}-${minutesAgo}-${kind}`,
  kind,
  studentId,
  title,
});

/** Historial académico (solo actividad dentro de la app). */
export const timelineSeed: TimelineEvent[] = [
  // Actividad actual derivada de cada alumno con actividad.
  ...seeds
    .filter((seed) => seed.activity && seed.minutesAgo !== undefined)
    .map((seed) =>
      event(
        seed.id,
        seed.minutesAgo ?? 0,
        seed.activity?.[0] === 'VIDEO'
          ? 'VIDEO'
          : seed.activity?.[0] === 'RESOURCE'
            ? 'RESOURCE'
            : seed.activity?.[0] === 'SEARCH'
              ? 'SEARCH'
              : seed.activity?.[0] === 'AI_CHAT'
                ? 'AI'
                : 'TASK',
        seed.activity?.[1] ?? '',
        seed.topic,
      ),
    ),
  event('s02', 12, 'ATTENTION', 'Solicitó ayuda docente', 'Ecuaciones de primer grado'),
  event('s02', 20, 'AI', 'Consultó al asistente IA', '«¿Cómo paso la x al otro lado?»'),
  event('s02', 35, 'SEARCH', 'Búsqueda: ecuaciones con x en ambos lados'),
  event(
    's02',
    26 * 60,
    'EVALUATION',
    'Práctica de apoyo calificada por IA',
    'Nota de práctica 13/20',
  ),
  event('s04', 7, 'ATTENTION', 'El asistente IA escaló el caso', '3 intentos sin acierto'),
  event('s04', 15, 'TASK', 'Tercer intento: regla de tres inversa', 'Sin acierto'),
  event('s04', 40, 'VIDEO', 'Video: Magnitudes inversamente proporcionales', 'Visto al 100 %'),
  event('s04', 3 * 24 * 60, 'EVALUATION', 'Nota corregida por docente', '9 → 10/20'),
  event('s11', 3, 'ATTENTION', 'Solicitó ayuda docente', 'Past simple'),
  event('s11', 18, 'RESOURCE', 'Recurso: tabla de verbos irregulares'),
  event('s17', 18, 'ATTENTION', 'El asistente IA escaló el caso', 'Intentos agotados'),
  event('s17', 30, 'TASK', 'Subió foto de la tarea del colegio', 'Fracciones mixtas'),
  event('s03', 18 * 60 + 20, 'ATTENTION', 'Atención docente finalizada', 'Inferencias'),
  event('s09', 85, 'ATTENTION', 'Atención docente finalizada', 'Potencias de exponente negativo'),
  event('s13', 30, 'EVALUATION', 'Práctica calificada por IA', 'Nota de práctica 18/20'),
  event('s01', 25, 'TASK', 'Completó la lección «Fracciones propias»'),
];

const line = (id: string, from: ChatLine['from'], minutesAgo: number, text: string): ChatLine => ({
  at: ago(minutesAgo),
  from,
  id,
  text,
});

/** Solicitudes en formato de vista; abajo se separan en contrato + detalle. */
const requestsDraft: HelpRequest[] = [
  {
    aiConversation: [
      line('r01-1', 'student', 22, '¿Cómo resuelvo 3x + 5 = x − 7?'),
      line(
        'r01-2',
        'ai',
        21,
        'Primero agrupa los términos con x en un lado: resta x en ambos miembros.',
      ),
      line('r01-3', 'student', 14, 'Me sale 2x = 2 y no sé si está bien.'),
      line(
        'r01-4',
        'ai',
        13,
        'Revisa el signo del 5 al pasarlo. Si sigues con dudas, tu docente puede ayudarte.',
      ),
    ],
    createdAt: ago(12),
    evidence: [
      { id: 'r01-e1', kind: 'PHOTO', name: 'tarea_ecuaciones_1.jpg' },
      { id: 'r01-e2', kind: 'PHOTO', name: 'tarea_ecuaciones_2.jpg' },
    ],
    id: 'r01',
    reasonKind: 'EXPLICIT',
    reasonText: 'No entiendo cómo despejar la x cuando está en ambos lados.',
    status: 'PENDING',
    studentId: 's02',
    subject: 'Matemática',
    task: {
      attempts: { max: 3, used: 2 },
      statement: 'Resuelve: 3x + 5 = x − 7 y comprueba tu resultado.',
      title: 'Tarea del colegio: ecuaciones',
    },
    topic: 'Ecuaciones de primer grado',
  },
  {
    aiConversation: [
      line('r02-1', 'student', 16, 'Si 4 obreros tardan 6 días, ¿8 obreros tardan 12?'),
      line('r02-2', 'ai', 15, 'Fíjate: más obreros, ¿más o menos días? Es una proporción inversa.'),
      line('r02-3', 'system', 7, 'Escalado automáticamente: 3 intentos sin acierto.'),
    ],
    createdAt: ago(7),
    evidence: [{ id: 'r02-e1', kind: 'PDF', name: 'practica_regla_de_tres.pdf' }],
    id: 'r02',
    reasonKind: 'AI_ESCALATION',
    reasonText: 'El asistente detectó 3 intentos sin acierto en regla de tres inversa.',
    status: 'PENDING',
    studentId: 's04',
    subject: 'Matemática',
    task: {
      attempts: { max: 3, used: 3 },
      statement: 'Resuelve 5 problemas de regla de tres simple inversa.',
      title: 'Práctica: regla de tres inversa',
    },
    topic: 'Proporcionalidad',
  },
  {
    aiConversation: [
      line('r03-1', 'student', 6, '¿Cuándo uso «did» y cuándo el verbo en pasado?'),
      line(
        'r03-2',
        'ai',
        5,
        'En oraciones afirmativas usa el verbo en pasado; «did» va en preguntas y negaciones.',
      ),
    ],
    createdAt: ago(3),
    evidence: [{ id: 'r03-e1', kind: 'PHOTO', name: 'ficha_past_simple.jpg' }],
    id: 'r03',
    reasonKind: 'EXPLICIT',
    reasonText: 'Sigo confundiendo «did» con el verbo en pasado.',
    status: 'PENDING',
    studentId: 's11',
    subject: 'Inglés',
    task: {
      attempts: { max: 3, used: 1 },
      statement: 'Completa 10 oraciones en past simple (afirmativas, negativas y preguntas).',
      title: 'Tarea del colegio: past simple',
    },
    topic: 'Past simple',
  },
  {
    aiConversation: [
      line('r04-1', 'student', 28, 'No me sale convertir 2 3/4.'),
      line('r04-2', 'ai', 27, 'Multiplica el entero por el denominador y suma el numerador.'),
      line('r04-3', 'system', 18, 'Escalado automáticamente: intentos agotados.'),
    ],
    createdAt: ago(18),
    evidence: [{ id: 'r04-e1', kind: 'PHOTO', name: 'fracciones_mixtas.jpg' }],
    id: 'r04',
    reasonKind: 'AI_ESCALATION',
    reasonText: 'Intentos agotados en la tarea de fracciones mixtas.',
    status: 'PENDING',
    studentId: 's17',
    subject: 'Matemática',
    task: {
      attempts: { max: 3, used: 3 },
      statement: 'Convierte 6 fracciones mixtas a impropias y ordénalas de menor a mayor.',
      title: 'Tarea del colegio: fracciones mixtas',
    },
    topic: 'Fracciones mixtas',
  },
  // Historial (cerradas).
  {
    aiConversation: [],
    createdAt: ago(18 * 60 + 50),
    evidence: [],
    id: 'r05',
    outcome: 'RESOLVED',
    reasonKind: 'EXPLICIT',
    reasonText: 'No sé encontrar las pistas del texto.',
    resolvedAt: ago(18 * 60 + 20),
    startedAt: ago(18 * 60 + 45),
    status: 'RESOLVED',
    studentId: 's03',
    subject: 'Comunicación',
    summary:
      'Se repasó cómo subrayar pistas del texto para hacer inferencias. Resolvió 2 preguntas sola.',
    task: {
      statement: 'Lee el cuento y responde 5 preguntas inferenciales.',
      title: 'Práctica: inferencias',
    },
    teacherId: 'demo-teacher',
    topic: 'Inferencias',
  },
  {
    aiConversation: [],
    createdAt: ago(110),
    evidence: [{ id: 'r06-e1', kind: 'PHOTO', name: 'potencias.jpg' }],
    id: 'r06',
    outcome: 'FOLLOW_UP',
    reasonKind: 'AI_ESCALATION',
    reasonText: 'Dudas recurrentes con exponentes negativos.',
    resolvedAt: ago(85),
    startedAt: ago(98),
    status: 'RESOLVED',
    studentId: 's09',
    subject: 'Matemática',
    summary: 'Entiende la regla; conviene una asesoría corta para practicar más ejercicios.',
    task: { statement: 'Simplifica 8 expresiones con potencias.', title: 'Práctica: potencias' },
    teacherId: 'demo-teacher',
    topic: 'Potencias de exponente negativo',
  },
  {
    aiConversation: [],
    createdAt: ago(2 * 24 * 60 + 70),
    evidence: [],
    id: 'r07',
    outcome: 'RESOLVED',
    reasonKind: 'EXPLICIT',
    reasonText: '¿Qué necesita la planta para la fotosíntesis?',
    resolvedAt: ago(2 * 24 * 60 + 45),
    startedAt: ago(2 * 24 * 60 + 60),
    status: 'RESOLVED',
    studentId: 's05',
    subject: 'Ciencia y Tecnología',
    summary: 'Se explicó con un esquema; completó la ficha del colegio.',
    task: {
      statement: 'Completa el esquema de la fotosíntesis.',
      title: 'Tarea del colegio: fotosíntesis',
    },
    teacherId: 'demo-teacher',
    topic: 'Fotosíntesis',
  },
];

/**
 * Escenario de volumen para pruebas visuales (solo desarrollo, variable
 * `EXPO_PUBLIC_TEACHER_DEMO_SCENARIO`; requiere reiniciar Metro):
 * - `default`: semilla normal (2 solicitudes en cola, asesorías próximas, 32 evaluaciones).
 * - `empty`: sin solicitudes pendientes, sin asesorías y sin evaluaciones (estados vacíos).
 * - `many`: +120 solicitudes en cola, +120 atenciones cerradas y +120 evaluaciones (con temas
 *   largos y algunas sin nota) para observar la carga incremental.
 * No es una regla de negocio: solo cambia el volumen de los datos simulados.
 */
export type DemoScenario = 'default' | 'empty' | 'many';
const rawScenario = process.env.EXPO_PUBLIC_TEACHER_DEMO_SCENARIO;
export const DEMO_SCENARIO: DemoScenario =
  __DEV__ && (rawScenario === 'empty' || rawScenario === 'many') ? rawScenario : 'default';

const BULK = 120;
const LONG_TOPIC =
  'Resolución de problemas con ecuaciones de primer grado y comprobación del resultado obtenido';
const pad = (value: number) => String(value).padStart(3, '0');

function bulkRequests(): HelpRequest[] {
  return Array.from({ length: BULK * 2 }, (_, index): HelpRequest => {
    const seed = seeds[index % seeds.length];
    const pending = index < BULK;
    const subject = seed.subject ?? 'Matemática';
    const topic = index % 7 === 0 ? LONG_TOPIC : (seed.topic ?? 'Repaso');
    const created = pending ? 20 + index : 24 * 60 + index * 40;
    return {
      aiConversation: [],
      createdAt: ago(created),
      evidence: [],
      id: `rx${pad(index)}`,
      outcome: pending ? undefined : index % 3 === 0 ? 'FOLLOW_UP' : 'RESOLVED',
      reasonKind: index % 4 === 0 ? 'AI_ESCALATION' : 'EXPLICIT',
      reasonText: 'Solicitud generada para la prueba de volumen.',
      resolvedAt: pending ? undefined : ago(created - 25),
      startedAt: pending ? undefined : ago(created - 8),
      status: pending ? 'PENDING' : 'RESOLVED',
      studentId: seed.id,
      subject,
      summary: pending ? undefined : 'Caso de la prueba de volumen.',
      task: { statement: 'Enunciado de prueba.', title: `Práctica: ${topic}` },
      teacherId: pending ? undefined : 'demo-teacher',
      topic,
    };
  });
}

function bulkEvaluations(): Evaluation[] {
  return Array.from({ length: BULK }, (_, index): Evaluation => {
    const seed = seeds[index % seeds.length];
    const subject = seed.subject ?? 'Matemática';
    const topic = index % 9 === 0 ? LONG_TOPIC : (seed.topic ?? 'Repaso');
    const grade = index % 11 === 5 ? undefined : clampGrade(6 + ((index * 7) % 15));
    return {
      aiFeedback: 'Retroalimentación de la prueba de volumen.',
      aiGrade: grade,
      attemptCount: 1 + (index % 3),
      corrections: [],
      effectiveGrade: grade,
      evidenceLabel: 'Evidencia simulada',
      id: `ev-x${pad(index)}`,
      status: index % 13 === 0 ? 'REVIEW_REQUESTED' : 'AI_GRADED',
      studentId: seed.id,
      submittedAt: ago(4 * 24 * 60 + index * 90),
      taskId: `x-task-${pad(index)}`,
      title: `Evaluación: ${topic}`,
      topic: `${subject} · ${topic}`,
    };
  });
}

const scenarioRequests: HelpRequest[] =
  DEMO_SCENARIO === 'empty'
    ? requestsDraft.filter((request) => request.status !== 'PENDING')
    : DEMO_SCENARIO === 'many'
      ? [...requestsDraft, ...bulkRequests()]
      : requestsDraft;

const scenarioEvaluations: Evaluation[] =
  DEMO_SCENARIO === 'empty'
    ? []
    : DEMO_SCENARIO === 'many'
      ? [...evaluationsSeed, ...bulkEvaluations()]
      : evaluationsSeed;

/** Detalle de presentación por solicitud (tarea, evidencias ficticias, conversación IA). */
export const requestDetailsSeed: Record<string, RequestDetail> = Object.fromEntries(
  scenarioRequests.map((request): [string, RequestDetail] => [
    request.id,
    {
      aiConversation: request.aiConversation,
      evidence: request.evidence,
      reasonKind: request.reasonKind,
      subject: request.subject,
      task: request.task,
    },
  ]),
);

/** Resultado de las atenciones ya cerradas (el contrato solo guarda el resumen). */
export const outcomesSeed: Record<string, AttentionOutcome> = Object.fromEntries(
  scenarioRequests
    .filter((request) => request.outcome)
    .map((request) => [request.id, request.outcome as AttentionOutcome]),
);

/** Estado de dominio inicial del servicio local de Codex. */
export const teacherDemoSnapshot: TeacherPortalSnapshot = {
  evaluations: scenarioEvaluations,
  helpRequests: scenarioRequests.map((request) => ({
    createdAt: request.createdAt,
    id: request.id,
    reason: request.reasonText,
    resolutionSummary: request.summary,
    resolvedAt: request.resolvedAt,
    startedAt: request.startedAt,
    status: request.status,
    studentId: request.studentId,
    teacherId: request.teacherId,
    topic: request.topic,
  })),
  students: studentsDomain,
};

const appointmentsDraft: Appointment[] = [
  {
    durationMin: 45,
    id: 'a01',
    startsAt: '2026-11-27T15:00:00-05:00',
    status: 'SCHEDULED',
    studentId: 's12',
    subject: 'Matemática',
    topic: 'Repaso de fracciones',
  },
  {
    durationMin: 30,
    id: 'a02',
    note: 'Seguimiento de la atención del 27/11.',
    startsAt: '2026-11-27T17:30:00-05:00',
    status: 'SCHEDULED',
    studentId: 's09',
    subject: 'Matemática',
    topic: 'Potencias de exponente negativo',
  },
  {
    durationMin: 30,
    id: 'a03',
    startsAt: '2026-11-28T09:30:00-05:00',
    status: 'SCHEDULED',
    studentId: 's21',
    subject: 'Comunicación',
    topic: 'Texto argumentativo',
  },
  {
    durationMin: 30,
    id: 'a04',
    startsAt: '2026-12-01T16:00:00-05:00',
    status: 'SCHEDULED',
    studentId: 's06',
    subject: 'Inglés',
    topic: 'Present simple',
  },
  {
    durationMin: 30,
    id: 'a05',
    startsAt: '2026-11-26T17:00:00-05:00',
    status: 'DONE',
    studentId: 's03',
    subject: 'Comunicación',
    topic: 'Comprensión lectora',
  },
  {
    durationMin: 45,
    id: 'a06',
    note: 'El alumno no se conectó (demo).',
    startsAt: '2026-11-25T11:00:00-05:00',
    status: 'CANCELLED',
    studentId: 's14',
    subject: 'Matemática',
    topic: 'Operaciones combinadas',
  },
];

export const appointmentsSeed: Appointment[] = DEMO_SCENARIO === 'empty' ? [] : appointmentsDraft;
