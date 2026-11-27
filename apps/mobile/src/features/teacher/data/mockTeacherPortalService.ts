import type {
  EvaluationCorrectionInput,
  HelpRequest,
  TeacherPortalService,
  TeacherPortalSnapshot,
} from '@academy/shared';

export class ActiveAttentionExistsError extends Error {
  constructor(readonly activeRequestId: string) {
    super('Ya existe una atención activa para este docente.');
    this.name = 'ActiveAttentionExistsError';
  }
}

export class DemoEntityNotFoundError extends Error {
  constructor(entity: string, id: string) {
    super(`${entity} no encontrado: ${id}`);
    this.name = 'DemoEntityNotFoundError';
  }
}

export class DemoGradeValidationError extends Error {
  constructor() {
    super('La calificación debe estar entre 0 y 20 y debe incluir un motivo.');
    this.name = 'DemoGradeValidationError';
  }
}

const initialSnapshot: TeacherPortalSnapshot = {
  students: [
    {
      activity: 'PRACTICING',
      average: 15.5,
      classroomId: 'aula-1',
      connection: 'ONLINE',
      curricularProgress: 62,
      id: 'student-lucia',
      lastActivityAt: '2026-11-27T14:26:00.000Z',
      modality: 'REINFORCEMENT',
      name: 'Lucía Torres',
      seatId: 'A-01',
      topic: 'Ecuaciones lineales',
    },
    {
      activity: 'AI_ASSISTANCE',
      classroomId: 'aula-1',
      connection: 'ONLINE',
      id: 'student-mateo',
      lastActivityAt: '2026-11-27T14:24:00.000Z',
      modality: 'SCHOOL_SUPPORT',
      name: 'Mateo Rojas',
      seatId: 'A-02',
      topic: 'Resumen de historia',
    },
    {
      activity: 'LEARNING',
      average: 17,
      classroomId: 'aula-2',
      connection: 'ONLINE',
      curricularProgress: 78,
      id: 'student-valeria',
      lastActivityAt: '2026-11-27T14:23:00.000Z',
      modality: 'REINFORCEMENT',
      name: 'Valeria Núñez',
      seatId: 'B-01',
      topic: 'Fracciones equivalentes',
    },
    {
      activity: 'IDLE',
      classroomId: 'aula-2',
      connection: 'OFFLINE',
      id: 'student-diego',
      lastActivityAt: '2026-11-27T13:58:00.000Z',
      modality: 'SCHOOL_SUPPORT',
      name: 'Diego Salas',
      seatId: 'B-02',
      topic: 'Tarea de ciencias',
    },
  ],
  helpRequests: [
    {
      createdAt: '2026-11-27T14:08:00.000Z',
      id: 'request-lucia',
      reason: 'Solicitó revisar el despeje del segundo paso.',
      status: 'PENDING',
      studentId: 'student-lucia',
      topic: 'Ecuaciones lineales',
    },
    {
      createdAt: '2026-11-27T14:13:00.000Z',
      id: 'request-mateo',
      reason: 'La IA escaló una duda sobre fuentes del resumen.',
      status: 'PENDING',
      studentId: 'student-mateo',
      topic: 'Resumen de historia',
    },
    {
      createdAt: '2026-11-27T12:35:00.000Z',
      id: 'request-valeria-closed',
      reason: 'Consultó el procedimiento de simplificación.',
      resolutionSummary: 'Repasó la simplificación con un ejemplo guiado.',
      resolvedAt: '2026-11-27T12:48:00.000Z',
      startedAt: '2026-11-27T12:39:00.000Z',
      status: 'RESOLVED',
      studentId: 'student-valeria',
      teacherId: 'demo-teacher',
      topic: 'Fracciones equivalentes',
    },
  ],
  evaluations: [
    {
      aiFeedback: 'El procedimiento es correcto; falta justificar el último despeje.',
      aiGrade: 16,
      attemptCount: 2,
      corrections: [],
      effectiveGrade: 16,
      evidenceLabel: 'Hoja de resolución · evidencia simulada',
      id: 'evaluation-lucia-equations',
      status: 'REVIEW_REQUESTED',
      studentId: 'student-lucia',
      submittedAt: '2026-11-27T13:56:00.000Z',
      taskId: 'task-equations-1',
      title: 'Práctica: ecuaciones de primer grado',
      topic: 'Álgebra · Ecuaciones lineales',
    },
    {
      aiFeedback: 'Identifica ideas principales y cita adecuadamente el texto base.',
      aiGrade: 18,
      attemptCount: 1,
      corrections: [],
      effectiveGrade: 18,
      evidenceLabel: 'Documento de resumen · evidencia simulada',
      id: 'evaluation-mateo-history',
      status: 'AI_GRADED',
      studentId: 'student-mateo',
      submittedAt: '2026-11-27T13:42:00.000Z',
      taskId: 'task-history-1',
      title: 'Resumen de la independencia',
      topic: 'Historia · Fuentes y síntesis',
    },
    {
      aiFeedback: 'Reconoce correctamente las fracciones equivalentes.',
      aiGrade: 14,
      attemptCount: 2,
      corrections: [
        {
          at: '2026-11-26T16:10:00.000Z',
          grade: 15,
          reason: 'Se acreditó el procedimiento mostrado en la evidencia.',
          teacherId: 'demo-teacher',
        },
      ],
      effectiveGrade: 15,
      evidenceLabel: 'Ejercicios resueltos · evidencia simulada',
      id: 'evaluation-valeria-fractions',
      status: 'TEACHER_CORRECTED',
      studentId: 'student-valeria',
      submittedAt: '2026-11-26T15:28:00.000Z',
      taskId: 'task-fractions-1',
      title: 'Práctica: fracciones equivalentes',
      topic: 'Matemática · Fracciones',
    },
  ],
};

function copySnapshot(snapshot: TeacherPortalSnapshot): TeacherPortalSnapshot {
  return structuredClone(snapshot);
}

/**
 * Adaptador local mutable para la demo. Su interfaz es intencionalmente asíncrona para poder
 * reemplazarlo por un adaptador HTTP sin obligar a las pantallas a conocer el transporte.
 */
export class MockTeacherPortalService implements TeacherPortalService {
  private snapshot: TeacherPortalSnapshot;

  constructor(seed: TeacherPortalSnapshot = initialSnapshot) {
    this.snapshot = copySnapshot(seed);
  }

  async getSnapshot() {
    return copySnapshot(this.snapshot);
  }

  async takeHelpRequest(requestId: string, teacherId: string) {
    const request = this.findRequest(requestId);
    if (request.status !== 'PENDING') return this.getSnapshot();

    const active = this.snapshot.helpRequests.find((item) => item.status === 'ACTIVE');
    if (active) throw new ActiveAttentionExistsError(active.id);

    request.status = 'ACTIVE';
    request.startedAt = '2026-11-27T14:30:00.000Z';
    request.teacherId = teacherId;
    return this.getSnapshot();
  }

  async resolveActiveAttention(requestId: string, summary?: string) {
    const request = this.findRequest(requestId);
    if (request.status !== 'ACTIVE') return this.getSnapshot();

    request.resolvedAt = '2026-11-27T14:48:00.000Z';
    request.resolutionSummary = summary?.trim() || 'Atención finalizada en la demo.';
    request.status = 'RESOLVED';
    return this.getSnapshot();
  }

  async correctEvaluation(evaluationId: string, input: EvaluationCorrectionInput) {
    const grade = Number(input.grade);
    if (!Number.isFinite(grade) || grade < 0 || grade > 20 || !input.reason.trim()) {
      throw new DemoGradeValidationError();
    }

    const evaluation = this.snapshot.evaluations.find((item) => item.id === evaluationId);
    if (!evaluation) throw new DemoEntityNotFoundError('Evaluación', evaluationId);

    evaluation.corrections.push({
      at: '2026-11-27T14:32:00.000Z',
      grade,
      reason: input.reason.trim(),
      teacherId: input.teacherId,
    });
    evaluation.effectiveGrade = grade;
    evaluation.status = 'TEACHER_CORRECTED';
    return this.getSnapshot();
  }

  private findRequest(id: string): HelpRequest {
    const request = this.snapshot.helpRequests.find((item) => item.id === id);
    if (!request) throw new DemoEntityNotFoundError('Solicitud', id);
    return request;
  }
}

export const mockTeacherPortalService = new MockTeacherPortalService();
