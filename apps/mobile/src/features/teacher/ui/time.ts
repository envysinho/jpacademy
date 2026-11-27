/**
 * Formato de fechas del portal docente. Acepta ISO en cualquier desplazamiento (la semilla usa
 * -05:00 y el servicio local escribe UTC) y siempre muestra la hora de la academia (-05:00),
 * sin depender de la zona horaria del dispositivo.
 */
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const ACADEMY_OFFSET = '-05:00';
const OFFSET_MS = -5 * 3600_000;

/** Minutos entre dos fechas ISO (b − a). */
export function minutesBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 60_000);
}

/** ISO en la hora de la academia a partir de milisegundos. */
export function toAcademyIso(ms: number) {
  return `${new Date(ms + OFFSET_MS).toISOString().slice(0, 19)}${ACADEMY_OFFSET}`;
}

/** Misma fecha expresada en la hora de la academia. */
const local = (iso: string) => toAcademyIso(Date.parse(iso));

/** Milisegundos para ordenar fechas con distinto desplazamiento. */
export const timeOf = (iso?: string) => (iso ? Date.parse(iso) : 0);

/** «10:42» */
export function clock(iso: string) {
  return local(iso).slice(11, 16);
}

const dayKey = (iso: string) => local(iso).slice(0, 10);

function dayDiff(iso: string, now: string) {
  return Math.round(
    (Date.parse(`${dayKey(iso)}T00:00:00Z`) - Date.parse(`${dayKey(now)}T00:00:00Z`)) / 86_400_000,
  );
}

/** «27 nov» */
export function shortDate(iso: string) {
  const value = local(iso);
  return `${Number(value.slice(8, 10))} ${MONTHS[Number(value.slice(5, 7)) - 1]}`;
}

/** «Hoy», «Ayer», «Mañana» o «vie 28 nov». */
export function dayLabel(iso: string, now: string) {
  const diff = dayDiff(iso, now);
  if (diff === 0) return 'Hoy';
  if (diff === -1) return 'Ayer';
  if (diff === 1) return 'Mañana';
  const weekday = WEEKDAYS[new Date(`${dayKey(iso)}T12:00:00Z`).getUTCDay()];
  return `${weekday} ${shortDate(iso)}`;
}

/** «Hace 3 min», «Hace 2 h», «Ayer, 16:10», «25 nov, 11:00». */
export function relativeTime(iso: string, now: string) {
  const minutes = minutesBetween(iso, now);
  if (minutes < 1) return 'Ahora';
  if (minutes < 60) return `Hace ${minutes} min`;
  const diff = dayDiff(iso, now);
  if (diff === 0) return `Hace ${Math.floor(minutes / 60)} h`;
  if (diff === -1) return `Ayer, ${clock(iso)}`;
  return `${shortDate(iso)}, ${clock(iso)}`;
}

/** «12 min», «1 h 05 min». */
export function duration(minutes: number) {
  if (minutes < 60) return `${Math.max(0, minutes)} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')} min` : ''}`;
}

export function isSameDay(a: string, b: string) {
  return dayKey(a) === dayKey(b);
}
