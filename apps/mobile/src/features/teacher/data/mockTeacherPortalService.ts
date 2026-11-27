import type {
  EvaluationCorrectionInput,
  HelpRequest,
  TeacherPortalService,
  TeacherPortalSnapshot,
} from '@academy/shared';

import { teacherDemoSnapshot } from '../mocks/teacherDemoSeed';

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

/** Semilla común del portal (alumnado, solicitudes y evaluaciones ficticias). */
const initialSnapshot: TeacherPortalSnapshot = teacherDemoSnapshot;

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
