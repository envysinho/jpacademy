import { z } from 'zod';

/** Contratos de lectura/escritura del portal docente. No describen endpoints. */
export const modalitySchema = z.enum(['REINFORCEMENT', 'SCHOOL_SUPPORT']);
export type Modality = z.infer<typeof modalitySchema>;

export const connectionSchema = z.enum(['ONLINE', 'OFFLINE', 'UNKNOWN']);
export type Connection = z.infer<typeof connectionSchema>;

export const activitySchema = z.enum([
  'LEARNING',
  'PRACTICING',
  'AI_ASSISTANCE',
  'IDLE',
  'UNKNOWN',
]);
export type Activity = z.infer<typeof activitySchema>;

export const requestStatusSchema = z.enum(['PENDING', 'ACTIVE', 'RESOLVED']);
export type RequestStatus = z.infer<typeof requestStatusSchema>;

export const studentSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  modality: modalitySchema,
  classroomId: z.string(),
  seatId: z.string().optional(),
  connection: connectionSchema,
  activity: activitySchema,
  topic: z.string().optional(),
  lastActivityAt: z.string().optional(),
  average: z.number().min(0).max(20).optional(),
  curricularProgress: z.number().min(0).max(100).optional(),
});
export type StudentSummary = z.infer<typeof studentSummarySchema>;

export const helpRequestSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  topic: z.string(),
  reason: z.string(),
  createdAt: z.string(),
  status: requestStatusSchema,
  teacherId: z.string().optional(),
  startedAt: z.string().optional(),
  resolvedAt: z.string().optional(),
  resolutionSummary: z.string().optional(),
});
export type HelpRequest = z.infer<typeof helpRequestSchema>;

export const gradeCorrectionSchema = z.object({
  grade: z.number().min(0).max(20),
  reason: z.string().min(1),
  teacherId: z.string(),
  at: z.string(),
});
export type GradeCorrection = z.infer<typeof gradeCorrectionSchema>;

export const evaluationStatusSchema = z.enum([
  'AI_GRADED',
  'REVIEW_REQUESTED',
  'TEACHER_CORRECTED',
]);
export type EvaluationStatus = z.infer<typeof evaluationStatusSchema>;

export const evaluationSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  taskId: z.string(),
  title: z.string(),
  topic: z.string(),
  submittedAt: z.string(),
  aiGrade: z.number().min(0).max(20).optional(),
  effectiveGrade: z.number().min(0).max(20).optional(),
  status: evaluationStatusSchema,
  corrections: z.array(gradeCorrectionSchema),
  attemptCount: z.number().int().positive(),
  aiFeedback: z.string(),
  evidenceLabel: z.string(),
});
export type Evaluation = z.infer<typeof evaluationSchema>;

export type EvaluationCorrectionInput = Pick<GradeCorrection, 'grade' | 'reason' | 'teacherId'>;

/** Puerto que reemplazará el adaptador local cuando haya backend. */
export interface TeacherPortalService {
  getSnapshot(): Promise<TeacherPortalSnapshot>;
  takeHelpRequest(requestId: string, teacherId: string): Promise<TeacherPortalSnapshot>;
  resolveActiveAttention(requestId: string, summary?: string): Promise<TeacherPortalSnapshot>;
  correctEvaluation(
    evaluationId: string,
    input: EvaluationCorrectionInput,
  ): Promise<TeacherPortalSnapshot>;
}

export type TeacherPortalSnapshot = {
  students: StudentSummary[];
  helpRequests: HelpRequest[];
  evaluations: Evaluation[];
};
