/**
 * Cálculos del módulo «Uso de IA y tokens». Todo sale de los eventos de consumo; nada se
 * escribe a mano por pantalla.
 *
 * - Tokens y dinero son métricas separadas, siempre con su unidad.
 * - El costo se calcula con la tarifa configurada de cada modelo (nunca un precio fijo en la UI).
 * - Cada evento se atribuye a un solo estudiante (o a «sistema»); el consumo de un docente es la
 *   suma de los eventos de sus estudiantes asignados, así ningún evento se cuenta dos veces.
 * - Los eventos `ESTIMATED` se cuentan, pero se informan aparte para no presentarlos como reales.
 */
import { toAcademyIso } from '@/features/teacher/ui/time';

import type {
  AiAlert,
  AiBudget,
  AiEventStatus,
  AiFeature,
  AiInteraction,
  AiModelRate,
  AiUsageEvent,
} from '../data/adminContract';

export type AiPeriod = 'today' | 'week' | 'month';

const DAY_MS = 86_400_000;

export const aiPeriodLabels: Record<AiPeriod, string> = {
  month: 'Este mes',
  today: 'Hoy',
  week: 'Últimos 7 días',
};

/** Comparación con el periodo anterior equivalente (misma duración). */
export const aiComparedLabels: Record<AiPeriod, string> = {
  month: 'frente al mes anterior',
  today: 'frente a ayer a esta hora',
  week: 'frente a los 7 días previos',
};

export const featureMeta: Record<AiFeature, { description: string; label: string }> = {
  AI_GRADING: { description: 'Evaluación automática de entregas', label: 'Calificación IA' },
  ASSISTANT: { description: 'Conversaciones y explicaciones', label: 'Asistente IA' },
  EXERCISE_GENERATION: {
    description: 'Creación de ejercicios similares',
    label: 'Generación de ejercicios',
  },
  OTHER: { description: 'Servicios de IA incorporados después', label: 'Otras funciones' },
  TASK_ANALYSIS: {
    description: 'Procesamiento de imágenes y respuestas',
    label: 'Análisis de tareas',
  },
};

export const FEATURE_ORDER: AiFeature[] = [
  'ASSISTANT',
  'TASK_ANALYSIS',
  'EXERCISE_GENERATION',
  'AI_GRADING',
  'OTHER',
];

export const interactionLabels: Record<AiInteraction, string> = {
  CONVERSATION: 'Conversación',
  EVALUATION: 'Evaluación',
  GENERATION: 'Generación',
  IMAGE: 'Imagen o documento',
};

export const eventStatusMeta: Record<
  AiEventStatus,
  { label: string; tone: 'learning' | 'waiting' | 'intervention' }
> = {
  ESTIMATED: { label: 'Estimado', tone: 'waiting' },
  FAILED: { label: 'Fallido', tone: 'intervention' },
  RECORDED: { label: 'Registrado', tone: 'learning' },
};

/** Inicio del día (hora de la academia) de una fecha ISO. */
function startOfDay(iso: string) {
  const offset = iso.slice(19) || '-05:00';
  return Date.parse(`${iso.slice(0, 10)}T00:00:00${offset}`);
}

/** Rango del periodo y del periodo anterior equivalente (misma duración). */
export function aiRange(period: AiPeriod, now: string) {
  const end = Date.parse(now);
  if (period === 'today') {
    const start = startOfDay(now);
    return { end, prevEnd: end - DAY_MS, prevStart: start - DAY_MS, start };
  }
  if (period === 'week') {
    return {
      end,
      prevEnd: end - 7 * DAY_MS,
      prevStart: end - 14 * DAY_MS,
      start: end - 7 * DAY_MS,
    };
  }
  const offset = now.slice(19) || '-05:00';
  const start = Date.parse(`${now.slice(0, 8)}01T00:00:00${offset}`);
  const year = Number(now.slice(0, 4));
  const month = Number(now.slice(5, 7));
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevStart = Date.parse(
    `${prevYear}-${String(prevMonth).padStart(2, '0')}-01T00:00:00${offset}`,
  );
  return { end, prevEnd: prevStart + (end - start), prevStart, start };
}

export function inRange(event: AiUsageEvent, start: number, end: number) {
  const at = Date.parse(event.at);
  return at >= start && at <= end;
}

export type RateTable = Map<string, AiModelRate>;
export const rateTable = (models: AiModelRate[]): RateTable =>
  new Map(models.map((model) => [model.id, model]));

/** Costo estimado de un evento con la tarifa configurada de su modelo (USD). */
export function costOf(event: AiUsageEvent, rates: RateTable) {
  const rate = rates.get(event.modelId);
  if (!rate) return 0;
  return (
    (event.inputTokens * rate.inputPerMillion + event.outputTokens * rate.outputPerMillion) /
    1_000_000
  );
}

export type UsageSummary = {
  cost: number;
  estimated: number;
  events: number;
  failed: number;
  input: number;
  output: number;
  total: number;
};

export const EMPTY_SUMMARY: UsageSummary = {
  cost: 0,
  estimated: 0,
  events: 0,
  failed: 0,
  input: 0,
  output: 0,
  total: 0,
};

export function summarize(events: AiUsageEvent[], rates: RateTable): UsageSummary {
  return events.reduce<UsageSummary>(
    (acc, event) => ({
      cost: acc.cost + costOf(event, rates),
      estimated: acc.estimated + (event.status === 'ESTIMATED' ? 1 : 0),
      events: acc.events + 1,
      failed: acc.failed + (event.status === 'FAILED' ? 1 : 0),
      input: acc.input + event.inputTokens,
      output: acc.output + event.outputTokens,
      total: acc.total + event.inputTokens + event.outputTokens,
    }),
    EMPTY_SUMMARY,
  );
}

/** Agrupa y resume por una clave; ordenado de mayor a menor costo. */
export function groupUsage<K extends string>(
  events: AiUsageEvent[],
  rates: RateTable,
  keyOf: (event: AiUsageEvent) => K | undefined,
) {
  const groups = new Map<K, AiUsageEvent[]>();
  events.forEach((event) => {
    const key = keyOf(event);
    if (key === undefined) return;
    groups.set(key, [...(groups.get(key) ?? []), event]);
  });
  return [...groups.entries()]
    .map(([key, items]) => ({ key, ...summarize(items, rates) }))
    .sort((a, b) => b.cost - a.cost || b.total - a.total);
}

const dayKey = (ms: number) => toAcademyIso(ms).slice(0, 10);

/** Serie diaria (incluye días sin consumo como 0: el periodo es continuo). */
export function dailySeries(events: AiUsageEvent[], rates: RateTable, start: number, end: number) {
  const days = new Map<string, { cost: number; tokens: number }>();
  for (let at = start; at <= end; at += DAY_MS) days.set(dayKey(at), { cost: 0, tokens: 0 });
  days.set(dayKey(end), days.get(dayKey(end)) ?? { cost: 0, tokens: 0 });
  events.forEach((event) => {
    const key = dayKey(Date.parse(event.at));
    const bucket = days.get(key);
    if (!bucket) return;
    bucket.cost += costOf(event, rates);
    bucket.tokens += event.inputTokens + event.outputTokens;
  });
  return [...days.entries()].map(([day, value]) => ({ day, ...value }));
}

/** Variación porcentual frente al periodo anterior (`undefined` si no hay base). */
export function variation(current: number, previous: number) {
  if (previous <= 0) return undefined;
  return ((current - previous) / previous) * 100;
}

/**
 * Alertas derivadas de los eventos (no se inventan): umbrales del presupuesto mensual cruzados
 * (este mes y el anterior, para el historial) e incrementos inusuales por estudiante (últimos
 * 3 días ≥ 4 veces su media de los 14 días previos y más de 50 000 tokens; criterio provisional).
 */
export function computeAiAlerts(
  events: AiUsageEvent[],
  models: AiModelRate[],
  budget: AiBudget,
  now: string,
): AiAlert[] {
  const rates = rateTable(models);
  const alerts: AiAlert[] = [];
  const current = aiRange('month', now);
  const months = [
    { end: current.end, label: 'de este mes', start: current.start },
    { end: current.start - 1, label: 'del mes anterior', start: current.prevStart },
  ];

  months.forEach((month, monthIndex) => {
    const inMonth = events
      .filter((event) => inRange(event, month.start, month.end))
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    let cumulative = 0;
    const crossed = new Set<number>();
    inMonth.forEach((event) => {
      cumulative += costOf(event, rates);
      budget.thresholds.forEach((threshold) => {
        if (crossed.has(threshold)) return;
        if (cumulative >= (budget.monthlyLimit * threshold) / 100) {
          crossed.add(threshold);
          alerts.push({
            at: event.at,
            detail: `Se superó el ${threshold} % del presupuesto de referencia ${month.label}. No se bloquea el uso (política pendiente).`,
            id: `th-${monthIndex}-${threshold}`,
            kind: 'THRESHOLD',
            level: threshold >= 100 ? 'critical' : threshold >= 80 ? 'warning' : 'info',
            title: `Consumo al ${threshold} % del presupuesto`,
          });
        }
      });
    });
  });

  const end = Date.parse(now);
  const recentStart = end - 3 * DAY_MS;
  const baseStart = recentStart - 14 * DAY_MS;
  const byStudent = new Map<string, { base: number; recent: number }>();
  events.forEach((event) => {
    if (!event.studentId) return;
    const at = Date.parse(event.at);
    if (at < baseStart || at > end) return;
    const bucket = byStudent.get(event.studentId) ?? { base: 0, recent: 0 };
    if (at >= recentStart) bucket.recent += event.inputTokens + event.outputTokens;
    else bucket.base += event.inputTokens + event.outputTokens;
    byStudent.set(event.studentId, bucket);
  });
  byStudent.forEach((value, studentId) => {
    const expected = (value.base / 14) * 3;
    if (value.recent > 50_000 && value.recent >= expected * 4) {
      alerts.push({
        at: now,
        detail: `${formatTokens(value.recent)} tokens en 3 días frente a ~${formatTokens(
          Math.round(expected),
        )} esperados por su media. Revisar el patrón, no el contenido de las conversaciones.`,
        id: `spike-${studentId}`,
        kind: 'SPIKE',
        level: 'warning',
        studentId,
        title: 'Incremento inusual de consumo',
      });
    }
  });

  return alerts.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

// ── Formato ─────────────────────────────────────────────────────────────────

const group3 = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** «845», «84,5 k», «1,23 M» (siempre acompañado de «tokens» en la interfaz). */
export function formatTokens(value: number) {
  if (value < 1000) return String(Math.round(value));
  if (value < 1_000_000)
    return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace('.', ',')} k`;
  return `${(value / 1_000_000).toFixed(2).replace('.', ',')} M`;
}

/** «12 345» */
export const formatCount = (value: number) => group3(String(Math.round(value)));

/** «US$ 12,34»; con `precise`, cuatro decimales para costos por evento. */
export function formatUsd(value: number, precise = false) {
  const [whole, decimals] = value.toFixed(precise ? 4 : 2).split('.');
  return `US$ ${group3(whole ?? '0')},${decimals}`;
}

/** «+12 %», «−8 %». */
export function formatVariation(value?: number) {
  if (value === undefined) return 'Sin base de comparación';
  const rounded = Math.round(value);
  if (rounded === 0) return 'Sin cambios';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} %`;
}
