/**
 * Semilla del panel de administrador (solo datos ficticios, sin red ni persistencia).
 *
 * - El **docente demo** y sus 21 estudiantes, solicitudes, evaluaciones, historial y asesorías
 *   salen tal cual de la semilla del portal docente (`teacherDemoSeed`), así las cifras de ese
 *   docente coinciden entre roles.
 * - Se generan, de forma **determinista** (misma semilla → mismos datos), cuatro docentes
 *   ficticios más con sus estudiantes, tres estudiantes recién inscritos sin docente asignado y
 *   los eventos de consumo de IA de los últimos 58 días.
 *
 * Los nombres de docentes y estudiantes son inventados. Las tarifas de IA son ficticias y se
 * guardan como configuración (no se fijan en la interfaz).
 */
import type { Evaluation } from '@academy/shared';

import { subjectVisual } from '@/features/teacher/components/subjectVisuals';
import {
  appointmentsSeed,
  DEMO_NOW,
  outcomesSeed,
  requestDetailsSeed,
  studentProfilesSeed,
  teacherDemoSnapshot,
  timelineSeed,
} from '@/features/teacher/mocks/teacherDemoSeed';
import type {
  ChatLine,
  CourseProgress,
  CurrentActivity,
  HelpRequest,
  SimulableStatus,
  StudentProfile,
  TimelineEvent,
} from '@/features/teacher/ui/portalContract';
import { toAcademyIso } from '@/features/teacher/ui/time';

import type {
  AdminAppointment,
  AdminStudent,
  AdminTeacher,
  AiBudget,
  AiFeature,
  AiInteraction,
  AiModelRate,
  AiUsageEvent,
  Modality,
  TeacherPresence,
} from '../data/adminContract';

export { DEMO_NOW };
export const DEMO_TEACHER_ID = 'demo-teacher';

const NOW_MS = Date.parse(DEMO_NOW);
const MINUTE = 60_000;
const DAY_MIN = 24 * 60;
const ago = (minutes: number) => toAcademyIso(NOW_MS - minutes * MINUTE);
const ahead = (minutes: number) => toAcademyIso(NOW_MS + minutes * MINUTE);

/** Generador pseudoaleatorio determinista (mulberry32). */
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const random = createRandom(20_261_127);
const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const chance = (probability: number) => random() < probability;
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
const round1 = (value: number) => Math.round(value * 10) / 10;
const clampGrade = (value: number) => Math.max(0, Math.min(20, round1(value)));
const pad = (value: number) => String(value).padStart(2, '0');

const TOPICS: Record<string, string[]> = {
  'Ciencia y Tecnología': [
    'Célula animal y vegetal',
    'Fotosíntesis',
    'Estados de la materia',
    'Fuerzas y movimiento',
  ],
  Comunicación: [
    'Comprensión lectora',
    'Texto argumentativo',
    'Tildación general',
    'Conectores lógicos',
  ],
  Historia: ['Culturas preincas', 'Independencia del Perú', 'Líneas de tiempo'],
  Inglés: ['Present simple', 'Past simple', 'Comparativos', 'Vocabulario: rutinas'],
  Matemática: [
    'Ecuaciones de primer grado',
    'Fracciones equivalentes',
    'Regla de tres',
    'Porcentajes',
    'Potencias',
    'Teorema de Pitágoras',
  ],
};

// ── Docentes ─────────────────────────────────────────────────────────────────

type TeacherConfig = {
  id: string;
  /** Minutos desde la última actividad. */
  lastMinutes: number;
  name: string;
  /** Solicitudes en espera a generar. */
  pending: number;
  presence: TeacherPresence;
  /** Probabilidad de que un estudiante sea de reforzamiento. */
  reinforcement: number;
  /** Atenciones cerradas en las últimas semanas. */
  resolved: number;
  students: number;
  subjects: string[];
};

const OTHER_TEACHERS: TeacherConfig[] = [
  {
    id: 't-carmen',
    lastMinutes: 2,
    name: 'Carmen Salinas',
    pending: 4,
    presence: 'AVAILABLE',
    reinforcement: 0.6,
    resolved: 14,
    students: 13,
    subjects: ['Matemática', 'Ciencia y Tecnología'],
  },
  {
    id: 't-jorge',
    lastMinutes: 1,
    name: 'Jorge Villanueva',
    pending: 2,
    presence: 'ATTENDING',
    reinforcement: 0.4,
    resolved: 11,
    students: 12,
    subjects: ['Comunicación', 'Historia'],
  },
  {
    id: 't-patricia',
    lastMinutes: 48,
    name: 'Patricia Olivares',
    pending: 1,
    presence: 'IDLE',
    reinforcement: 0.5,
    resolved: 8,
    students: 11,
    subjects: ['Inglés', 'Comunicación'],
  },
  {
    id: 't-ricardo',
    lastMinutes: 20 * 60,
    name: 'Ricardo Mendoza',
    pending: 2,
    presence: 'OFFLINE',
    reinforcement: 0.7,
    resolved: 6,
    students: 12,
    subjects: ['Matemática', 'Historia'],
  },
];

const initialsOf = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

// ── Estudiantes generados ───────────────────────────────────────────────────

const FIRST = [
  'Andrea',
  'Benjamín',
  'Carla',
  'Daniel',
  'Elena',
  'Fabián',
  'Gabriela',
  'Hugo',
  'Inés',
  'Javier',
  'Karla',
  'Leonardo',
  'Martina',
  'Omar',
  'Olivia',
  'Pablo',
  'Rafaela',
  'Samuel',
  'Tatiana',
  'Valeria',
  'Zoe',
  'Alonso',
  'Bianca',
  'César',
  'Daniela',
  'Esteban',
  'Fernanda',
  'Gonzalo',
  'Julieta',
  'Marcelo',
];
const LAST = [
  'Aguilar',
  'Benites',
  'Campos',
  'Delgado',
  'Espinoza',
  'Fuentes',
  'Guzmán',
  'Huerta',
  'Ibarra',
  'Lozano',
  'Morales',
  'Navarro',
  'Ochoa',
  'Palomino',
  'Quiroz',
  'Rojas',
  'Sánchez',
  'Tello',
  'Ugarte',
  'Valdivia',
  'Zapata',
];

const usedNames = new Set(teacherDemoSnapshot.students.map((student) => student.name));
function nextName() {
  for (;;) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
}

const STRENGTHS = [
  'Constancia: estudia casi todos los días de la semana de ejemplo.',
  'Consulta al asistente antes de entregar.',
  'Explica con sus palabras el procedimiento.',
  'Termina las prácticas dentro del plazo.',
];
const DIFFICULTIES = [
  'Pasos intermedios incompletos en problemas largos.',
  'Confunde conceptos cercanos del mismo tema.',
  'Abandona la práctica tras dos intentos fallidos.',
  'Lectura apresurada del enunciado.',
];

function activityFor(status: SimulableStatus, topic: string): CurrentActivity | undefined {
  if (status === 'LEARNING') {
    return { kind: 'VIDEO', label: `Video: ${topic}`, videoProgress: between(15, 90) };
  }
  if (status === 'PRACTICING') return { kind: 'EXERCISE', label: `Práctica: ${topic}` };
  if (status === 'AI_ASSISTANCE') return { kind: 'AI_CHAT', label: `Asistente IA: ${topic}` };
  return undefined;
}

type Draft = Omit<AdminStudent, 'average' | 'status'> & { baseActivity: SimulableStatus };

function makeStudent(id: string, teacherId: string | undefined, subjects: string[], bias: number) {
  const modality: Modality = chance(bias) ? 'REINFORCEMENT' : 'SCHOOL_SUPPORT';
  const subject = pick(subjects);
  const topic = pick(TOPICS[subject] ?? ['Repaso']);
  const roll = random();
  const connection = roll < 0.6 ? 'ONLINE' : roll < 0.95 ? 'OFFLINE' : 'UNKNOWN';
  const baseActivity: SimulableStatus =
    connection === 'ONLINE'
      ? pick<SimulableStatus>(['LEARNING', 'PRACTICING', 'PRACTICING', 'AI_ASSISTANCE', 'IDLE'])
      : 'IDLE';
  const lastMinutes =
    connection === 'ONLINE' ? between(1, 35) : connection === 'OFFLINE' ? between(180, 5000) : 0;
  const name = nextName();
  const isReinforcement = modality === 'REINFORCEMENT';
  const courses: CourseProgress[] | undefined = isReinforcement
    ? subjects.map((item, index) => {
        const visual = subjectVisual(item);
        return {
          color: visual.color,
          icon: visual.icon,
          id: `${id}-c${index}`,
          progress: between(12, 92),
          title: item,
          unitLabel: `Unidad ${between(1, 5)} · ${pick(TOPICS[item] ?? ['Repaso'])}`,
        };
      })
    : undefined;
  const profile: StudentProfile = {
    activity: activityFor(baseActivity, topic),
    courses,
    initials: initialsOf(name),
    observations: {
      difficulties: chance(0.7) ? [pick(DIFFICULTIES)] : [],
      strengths: [pick(STRENGTHS)],
    },
    pendingTasks: Array.from({ length: between(0, 2) }, (_, index) => ({
      date: ahead(between(1, 6) * DAY_MIN),
      id: `${id}-pt${index}`,
      status: chance(0.6) ? ('PENDING' as const) : ('SUBMITTED' as const),
      subject,
      title: isReinforcement
        ? `Práctica: ${pick(TOPICS[subject] ?? [topic])}`
        : 'Tarea del colegio',
    })),
    schoolTopics: isReinforcement
      ? undefined
      : Array.from({ length: between(2, 4) }, () => {
          const topicSubject = pick(subjects);
          return {
            lastAt: ago(between(60, 9 * DAY_MIN)),
            sessions: between(1, 6),
            subject: topicSubject,
            topic: pick(TOPICS[topicSubject] ?? ['Repaso']),
          };
        }).filter(
          (item, index, list) => list.findIndex((other) => other.topic === item.topic) === index,
        ),
    subject,
    summary: isReinforcement
      ? `Sigue el plan de reforzamiento en ${subjects.join(' y ')}. Datos de ejemplo.`
      : `Trae tareas del colegio, sobre todo de ${subject}. Datos de ejemplo.`,
  };
  const draft: Draft = {
    ...profile,
    baseActivity,
    classroomId: 'room-virtual',
    connection,
    curricularProgress: isReinforcement ? between(10, 88) : undefined,
    id,
    lastActivityAt: lastMinutes ? ago(lastMinutes) : undefined,
    modality,
    name,
    teacherId,
    topic,
  };
  return draft;
}

const generatedStudents: Draft[] = [
  ...OTHER_TEACHERS.flatMap((teacher, teacherIndex) =>
    Array.from({ length: teacher.students }, (_, index) =>
      makeStudent(
        `g${teacherIndex + 1}${pad(index + 1)}`,
        teacher.id,
        teacher.subjects,
        teacher.reinforcement,
      ),
    ),
  ),
  // Recién inscritos, todavía sin docente asignado.
  ...Array.from({ length: 3 }, (_, index) =>
    makeStudent(`u${pad(index + 1)}`, undefined, ['Matemática', 'Comunicación'], 0.5),
  ),
];

/** Estudiantes del docente demo (contrato de Codex + perfil de la semilla docente). */
const demoStudents: Draft[] = teacherDemoSnapshot.students.map((student) => ({
  ...(studentProfilesSeed[student.id] ?? {
    initials: initialsOf(student.name),
    observations: { difficulties: [], strengths: [] },
    pendingTasks: [],
    summary: 'Sin resumen disponible.',
  }),
  baseActivity: student.activity === 'UNKNOWN' ? 'IDLE' : student.activity,
  classroomId: student.classroomId,
  connection: student.connection,
  curricularProgress: student.curricularProgress,
  id: student.id,
  lastActivityAt: student.lastActivityAt,
  modality: student.modality,
  name: student.name,
  seatId: student.seatId,
  teacherId: DEMO_TEACHER_ID,
  topic: student.topic,
}));

export const studentDrafts: Draft[] = [...demoStudents, ...generatedStudents];
const draftById = new Map(studentDrafts.map((student) => [student.id, student]));

// ── Solicitudes de ayuda ────────────────────────────────────────────────────

const EXPLICIT_REASONS = [
  'No entiendo cómo seguir desde el segundo paso.',
  'Revisé el video y sigo sin entender el ejemplo.',
  'Mi respuesta no coincide con la del libro.',
  '¿Me pueden explicar el procedimiento otra vez?',
];
const AI_REASON =
  'El asistente detectó varios intentos fallidos seguidos y sugirió apoyo de un docente.';

function makeRequest(
  id: string,
  student: Draft,
  options: {
    createdMinutes: number;
    outcome?: 'RESOLVED' | 'FOLLOW_UP';
    startedAfter?: number;
    duration?: number;
    status: HelpRequest['status'];
    teacherId?: string;
    topic?: string;
  },
): HelpRequest {
  const subject = student.subject ?? 'Matemática';
  const topic = options.topic ?? pick(TOPICS[subject] ?? ['Repaso']);
  const reasonKind = chance(0.3) ? 'AI_ESCALATION' : 'EXPLICIT';
  const createdAt = ago(options.createdMinutes);
  const startedAt =
    options.startedAfter === undefined
      ? undefined
      : ago(options.createdMinutes - options.startedAfter);
  const resolvedAt =
    options.status === 'RESOLVED' && options.startedAfter !== undefined
      ? ago(options.createdMinutes - options.startedAfter - (options.duration ?? 15))
      : undefined;
  const conversation: ChatLine[] =
    reasonKind === 'AI_ESCALATION'
      ? [
          { at: createdAt, from: 'student', id: `${id}-c1`, text: `No me sale: ${topic}.` },
          {
            at: createdAt,
            from: 'ai',
            id: `${id}-c2`,
            text: 'Probemos con un ejemplo más simple. Si sigues con dudas, aviso a un docente.',
          },
        ]
      : [];
  return {
    aiConversation: conversation,
    createdAt,
    evidence: [],
    id,
    outcome: options.status === 'RESOLVED' ? (options.outcome ?? 'RESOLVED') : undefined,
    reasonKind,
    reasonText: reasonKind === 'AI_ESCALATION' ? AI_REASON : pick(EXPLICIT_REASONS),
    resolvedAt,
    startedAt,
    status: options.status,
    studentId: student.id,
    subject,
    summary:
      options.status === 'RESOLVED'
        ? options.outcome === 'FOLLOW_UP'
          ? 'Se explicó el procedimiento; queda una asesoría de seguimiento.'
          : 'Se resolvió la duda con un ejemplo guiado.'
        : undefined,
    task: { statement: 'Enunciado de ejemplo (demo).', title: `Práctica: ${topic}` },
    teacherId: options.teacherId,
    topic,
  };
}

/** Solicitudes del docente demo (contrato + detalle de presentación de la semilla docente). */
const demoRequests: HelpRequest[] = teacherDemoSnapshot.helpRequests.map((request) => {
  const detail = requestDetailsSeed[request.id];
  return {
    aiConversation: detail?.aiConversation ?? [],
    createdAt: request.createdAt,
    evidence: detail?.evidence ?? [],
    id: request.id,
    outcome: request.status === 'RESOLVED' ? (outcomesSeed[request.id] ?? 'RESOLVED') : undefined,
    reasonKind: detail?.reasonKind ?? 'EXPLICIT',
    reasonText: request.reason,
    resolvedAt: request.resolvedAt,
    startedAt: request.startedAt,
    status: request.status,
    studentId: request.studentId,
    subject: detail?.subject ?? 'Sin materia',
    summary: request.resolutionSummary,
    task: detail?.task ?? { statement: 'Sin enunciado disponible.', title: 'Solicitud de ayuda' },
    // En la semilla docente las atenciones cerradas sin docente son del docente demo.
    teacherId:
      request.status === 'PENDING' ? request.teacherId : (request.teacherId ?? DEMO_TEACHER_ID),
    topic: request.topic,
  };
});

const generatedRequests: HelpRequest[] = [];
OTHER_TEACHERS.forEach((teacher, teacherIndex) => {
  const own = generatedStudents.filter((student) => student.teacherId === teacher.id);
  const online = own.filter((student) => student.connection === 'ONLINE');
  const prefix = `gr${teacherIndex + 1}`;
  for (let index = 0; index < teacher.pending; index += 1) {
    const student = (online[index % Math.max(1, online.length)] ?? own[index]) as Draft;
    generatedRequests.push(
      makeRequest(`${prefix}p${index}`, student, {
        createdMinutes: between(4, teacher.presence === 'OFFLINE' ? 70 : 34),
        status: 'PENDING',
      }),
    );
  }
  if (teacher.presence === 'ATTENDING') {
    const student = online[online.length - 1] ?? own[0];
    if (student) {
      generatedRequests.push(
        makeRequest(`${prefix}a0`, student, {
          createdMinutes: 21,
          startedAfter: 12,
          status: 'ACTIVE',
          teacherId: teacher.id,
        }),
      );
    }
  }
  for (let index = 0; index < teacher.resolved; index += 1) {
    const student = pick(own);
    generatedRequests.push(
      makeRequest(`${prefix}r${pad(index)}`, student, {
        createdMinutes: between(2 * 60, 20 * DAY_MIN),
        duration: between(6, 35),
        outcome: chance(0.25) ? 'FOLLOW_UP' : 'RESOLVED',
        startedAfter: between(2, 26),
        status: 'RESOLVED',
        teacherId: teacher.id,
      }),
    );
  }
});

// Solicitud recurrente: el mismo estudiante pide ayuda varias veces sobre el mismo tema.
const recurrent = generatedStudents.find((student) => student.teacherId === 't-carmen');
if (recurrent) {
  [3, 5, 8].forEach((days, index) => {
    generatedRequests.push(
      makeRequest(`grrec${index}`, recurrent, {
        createdMinutes: days * DAY_MIN + 120,
        duration: 14,
        outcome: 'FOLLOW_UP',
        startedAfter: 9,
        status: 'RESOLVED',
        teacherId: 't-carmen',
        topic: 'Ecuaciones de primer grado',
      }),
    );
  });
}

// Estudiante sin docente asignado que ya pidió ayuda.
const unassigned = generatedStudents.find((student) => !student.teacherId);
if (unassigned) {
  generatedRequests.push(
    makeRequest('grunassigned', unassigned, { createdMinutes: 27, status: 'PENDING' }),
  );
}

export const requestsSeed: HelpRequest[] = [...demoRequests, ...generatedRequests];

// ── Evaluaciones ────────────────────────────────────────────────────────────

const FEEDBACK = [
  'Procedimiento correcto; justifica mejor el último paso.',
  'Identifica el planteamiento, pero hay errores en la resolución.',
  'Buen manejo del tema; revisa la presentación del resultado.',
  'Respuestas incompletas en los ejercicios con más pasos.',
];
const CORRECTION_REASONS = [
  'Se acreditó el procedimiento mostrado en la evidencia.',
  'La IA no leyó bien la foto; se revisó a mano.',
  'Respuesta equivalente válida.',
];

const generatedEvaluations: Evaluation[] = generatedStudents.flatMap((student) => {
  const level = between(7, 18);
  return Array.from({ length: between(1, 4) }, (_, index): Evaluation => {
    const subject = student.subject ?? 'Matemática';
    const topic = pick(TOPICS[subject] ?? ['Repaso']);
    const submittedMinutes = between(3 * 60, 28 * DAY_MIN);
    const aiGrade = chance(0.04) ? undefined : clampGrade(level + between(-3, 3));
    const roll = random();
    const canCorrect = Boolean(student.teacherId) && aiGrade !== undefined;
    const status: Evaluation['status'] =
      roll < 0.12
        ? 'REVIEW_REQUESTED'
        : roll < 0.3 && canCorrect
          ? 'TEACHER_CORRECTED'
          : 'AI_GRADED';
    const corrected =
      status === 'TEACHER_CORRECTED' && aiGrade !== undefined
        ? clampGrade(aiGrade + pick([1, 1.5, 2, -1]))
        : undefined;
    const isSchool = student.modality === 'SCHOOL_SUPPORT';
    return {
      aiFeedback: pick(FEEDBACK),
      aiGrade,
      attemptCount: between(1, 3),
      corrections:
        corrected !== undefined && student.teacherId
          ? [
              {
                at: ago(submittedMinutes - between(60, 1400)),
                grade: corrected,
                reason: pick(CORRECTION_REASONS),
                teacherId: student.teacherId,
              },
            ]
          : [],
      effectiveGrade: corrected ?? aiGrade,
      evidenceLabel: `${isSchool ? 'Foto de la tarea' : 'Hoja de resolución'} · evidencia simulada`,
      id: `gev-${student.id}-${index}`,
      status,
      studentId: student.id,
      submittedAt: ago(submittedMinutes),
      taskId: `${student.id}-task-${index}`,
      title: isSchool ? `Práctica de apoyo: ${topic}` : `Evaluación: ${topic}`,
      topic: `${subject} · ${topic}`,
    };
  });
});

export const evaluationsSeedAdmin: Evaluation[] = [
  ...teacherDemoSnapshot.evaluations,
  ...generatedEvaluations,
];

// ── Asesorías ───────────────────────────────────────────────────────────────

const generatedAppointments: AdminAppointment[] = OTHER_TEACHERS.flatMap(
  (teacher, teacherIndex) => {
    const own = generatedStudents.filter((student) => student.teacherId === teacher.id);
    return Array.from({ length: between(2, 3) + 1 }, (_, index): AdminAppointment => {
      const student = pick(own);
      const subject = student.subject ?? 'Matemática';
      const past = index === 0;
      const slot = past ? -between(1, 4) * DAY_MIN : between(0, 5) * DAY_MIN + between(5, 9) * 60;
      return {
        durationMin: pick([30, 45]),
        id: `ga${teacherIndex + 1}${index}`,
        startsAt: past ? ago(-slot) : ahead(slot),
        status: past ? (chance(0.8) ? 'DONE' : 'CANCELLED') : 'SCHEDULED',
        studentId: student.id,
        subject,
        teacherId: teacher.id,
        topic: pick(TOPICS[subject] ?? ['Repaso']),
      };
    });
  },
);

export const appointmentsSeedAdmin: AdminAppointment[] = [
  ...appointmentsSeed.map((item) => ({ ...item, teacherId: DEMO_TEACHER_ID })),
  ...generatedAppointments,
];

// ── Historial académico ─────────────────────────────────────────────────────

const TIMELINE_TEMPLATES: { kind: TimelineEvent['kind']; title: (topic: string) => string }[] = [
  { kind: 'VIDEO', title: (topic) => `Vio el video «${topic}»` },
  { kind: 'SEARCH', title: (topic) => `Buscó «${topic.toLowerCase()}»` },
  { kind: 'RESOURCE', title: () => 'Abrió una ficha de repaso' },
  { kind: 'AI', title: (topic) => `Consultó al asistente sobre ${topic.toLowerCase()}` },
  { kind: 'TASK', title: () => 'Entregó una práctica' },
];

const generatedTimeline: TimelineEvent[] = generatedStudents.flatMap((student) =>
  Array.from({ length: between(2, 5) }, (_, index): TimelineEvent => {
    const template = pick(TIMELINE_TEMPLATES);
    const topic = student.topic ?? 'Repaso';
    return {
      at: ago(between(10, 6 * DAY_MIN)),
      detail: student.subject,
      id: `gtl-${student.id}-${index}`,
      kind: template.kind,
      studentId: student.id,
      title: template.title(topic),
    };
  }),
);

export const timelineSeedAdmin: TimelineEvent[] = [...timelineSeed, ...generatedTimeline];

// ── Docentes ────────────────────────────────────────────────────────────────

const subjectsOf = (teacherId: string) => [
  ...new Set(
    studentDrafts
      .filter((student) => student.teacherId === teacherId)
      .map((student) => student.subject)
      .filter((value): value is string => Boolean(value)),
  ),
];

export const teachersSeed: AdminTeacher[] = [
  {
    id: DEMO_TEACHER_ID,
    initials: 'DD',
    lastActivityAt: ago(3),
    modalities: ['REINFORCEMENT', 'SCHOOL_SUPPORT'],
    name: 'Docente demo',
    presence: 'AVAILABLE',
    subjects: subjectsOf(DEMO_TEACHER_ID).slice(0, 3),
  },
  ...OTHER_TEACHERS.map((teacher) => ({
    id: teacher.id,
    initials: initialsOf(teacher.name),
    lastActivityAt: ago(teacher.lastMinutes),
    modalities: [
      ...new Set(
        generatedStudents
          .filter((student) => student.teacherId === teacher.id)
          .map((student) => student.modality),
      ),
    ],
    name: teacher.name,
    presence: teacher.presence,
    subjects: teacher.subjects,
  })),
];

/** Inicios de sesión de los docentes (los demás eventos se derivan de solicitudes y notas). */
export const teacherSessionsSeed = teachersSeed.flatMap((teacher) =>
  Array.from({ length: teacher.presence === 'OFFLINE' ? 4 : 7 }, (_, index) => ({
    at:
      index === 0
        ? ago(
            teacher.presence === 'OFFLINE'
              ? (OTHER_TEACHERS.find((item) => item.id === teacher.id)?.lastMinutes ?? 0) + 180
              : between(60, 150),
          )
        : ago(index * DAY_MIN + between(-90, 240)),
    id: `ses-${teacher.id}-${index}`,
    teacherId: teacher.id,
  })),
);

// ── Inteligencia artificial ─────────────────────────────────────────────────

/** Tarifas ficticias de demostración (USD por millón de tokens). No son precios reales. */
export const aiModelsSeed: AiModelRate[] = [
  {
    currency: 'USD',
    description: 'Respuestas breves y conversación',
    id: 'model-a',
    inputPerMillion: 0.8,
    label: 'Modelo A · rápido',
    outputPerMillion: 4,
    validFrom: '2026-10-01T00:00:00-05:00',
  },
  {
    currency: 'USD',
    description: 'Explicaciones, ejercicios y calificación',
    id: 'model-b',
    inputPerMillion: 3,
    label: 'Modelo B · general',
    outputPerMillion: 15,
    validFrom: '2026-10-01T00:00:00-05:00',
  },
  {
    currency: 'USD',
    description: 'Lectura de fotos y documentos',
    id: 'model-c',
    inputPerMillion: 5,
    label: 'Modelo C · visión',
    outputPerMillion: 20,
    validFrom: '2026-10-01T00:00:00-05:00',
  },
];

/** Presupuesto de referencia: solo avisa (no hay política aprobada de bloqueo). */
export const aiBudgetSeed: AiBudget = {
  currency: 'USD',
  monthlyLimit: 32,
  thresholds: [50, 80, 100],
};

type FeatureProfile = {
  feature: AiFeature;
  input: [number, number];
  interaction: AiInteraction;
  model: string;
  output: [number, number];
};

const FEATURE_PROFILES: Record<AiFeature, FeatureProfile> = {
  AI_GRADING: {
    feature: 'AI_GRADING',
    input: [1200, 2600],
    interaction: 'EVALUATION',
    model: 'model-b',
    output: [180, 480],
  },
  ASSISTANT: {
    feature: 'ASSISTANT',
    input: [700, 2400],
    interaction: 'CONVERSATION',
    model: 'model-a',
    output: [250, 900],
  },
  EXERCISE_GENERATION: {
    feature: 'EXERCISE_GENERATION',
    input: [400, 900],
    interaction: 'GENERATION',
    model: 'model-b',
    output: [600, 1500],
  },
  OTHER: {
    feature: 'OTHER',
    input: [300, 800],
    interaction: 'GENERATION',
    model: 'model-a',
    output: [100, 300],
  },
  TASK_ANALYSIS: {
    feature: 'TASK_ANALYSIS',
    input: [1600, 4200],
    interaction: 'IMAGE',
    model: 'model-c',
    output: [250, 700],
  },
};

/** Mezcla de funcionalidades por modalidad (acompañamiento usa más fotos y asistente). */
const MIX: Record<Modality, AiFeature[]> = {
  REINFORCEMENT: [
    'ASSISTANT',
    'ASSISTANT',
    'ASSISTANT',
    'EXERCISE_GENERATION',
    'EXERCISE_GENERATION',
    'AI_GRADING',
    'AI_GRADING',
    'TASK_ANALYSIS',
  ],
  SCHOOL_SUPPORT: [
    'ASSISTANT',
    'ASSISTANT',
    'ASSISTANT',
    'TASK_ANALYSIS',
    'TASK_ANALYSIS',
    'TASK_ANALYSIS',
    'EXERCISE_GENERATION',
    'AI_GRADING',
  ],
};

const HISTORY_DAYS = 58;

function eventMinutes(day: number) {
  // Hoy solo hay actividad desde las 7:00 hasta la hora demo (9:30).
  if (day === 0) return between(1, 150);
  return day * DAY_MIN - between(8 * 60, 21 * 60) + 9.5 * 60;
}

function makeEvent(
  id: string,
  feature: AiFeature,
  minutes: number,
  studentId?: string,
  scale = 1,
): AiUsageEvent {
  const profile = FEATURE_PROFILES[feature];
  // Variante: parte del asistente usa el modelo general para explicaciones largas.
  const modelId = feature === 'ASSISTANT' && chance(0.25) ? 'model-b' : profile.model;
  const roll = random();
  const status = roll < 0.01 ? 'FAILED' : roll < 0.06 ? 'ESTIMATED' : 'RECORDED';
  return {
    at: ago(Math.max(1, Math.round(minutes))),
    feature,
    id,
    inputTokens: Math.round(between(...profile.input) * scale),
    interaction: profile.interaction,
    modelId,
    outputTokens: status === 'FAILED' ? 0 : Math.round(between(...profile.output) * scale),
    status,
    studentId,
  };
}

function buildAiEvents() {
  const events: AiUsageEvent[] = [];
  let counter = 0;
  const nextId = () => `ai-${String((counter += 1)).padStart(5, '0')}`;
  studentDrafts.forEach((student) => {
    // Los recién inscritos solo tienen actividad reciente.
    const days = student.teacherId ? HISTORY_DAYS : 6;
    const intensity = student.modality === 'SCHOOL_SUPPORT' ? 0.62 : 0.52;
    for (let day = days - 1; day >= 0; day -= 1) {
      // Hoy solo han pasado unas horas: menos eventos (comparable con ayer a la misma hora).
      if (!chance(day === 0 ? (student.connection === 'ONLINE' ? 0.35 : 0.02) : intensity)) {
        continue;
      }
      const count = day === 0 ? 1 : between(1, 3);
      for (let index = 0; index < count; index += 1) {
        events.push(
          makeEvent(nextId(), pick(MIX[student.modality]), eventMinutes(day), student.id),
        );
      }
    }
  });
  // Consumo de sistema (sin estudiante): resúmenes automáticos diarios.
  for (let day = HISTORY_DAYS - 1; day >= 1; day -= 1) {
    events.push(makeEvent(nextId(), 'OTHER', day * DAY_MIN - 2 * 60));
  }
  // Incremento inusual de un estudiante en los últimos tres días (para la alerta).
  const spike = generatedStudents.find(
    (student) => student.teacherId === 't-jorge' && student.connection === 'ONLINE',
  );
  if (spike) {
    for (let day = 2; day >= 0; day -= 1) {
      for (let index = 0; index < (day === 0 ? 3 : 9); index += 1) {
        events.push(makeEvent(nextId(), 'ASSISTANT', eventMinutes(day), spike.id, 2.2));
      }
    }
  }
  return events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export const aiEventsSeed: AiUsageEvent[] = buildAiEvents();

export const draftOf = (id: string) => draftById.get(id);
