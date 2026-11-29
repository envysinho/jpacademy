import { Activity, ChevronRight, CircleAlert, MonitorPlay } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { brand, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ACTIVITY_ROW_HEIGHT, ActivityRow } from '../components/ActivityRow';
import { StatusChip } from '../components/Chips';
import { CountChip } from '../components/CountChip';
import { PanelState } from '../components/PanelState';
import { STATUS_ORDER, statusMeta } from '../components/statusVisuals';
import { StudentThumb } from '../components/StudentThumb';
import { TeacherHero } from '../components/TeacherHero';
import type { TeacherNavigate } from '../ui/navigation';
import type { StudentRecord } from '../ui/portalContract';
import {
  homeMetrics,
  pendingRequests,
  studentById,
  timelineFor,
  waitingMinutes,
} from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { duration } from '../ui/time';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
/** Vista previa: como máximo tres filas completas (menos si no caben), sin scroll ni recorte. */
const PREVIEW_MAX = 3;
const ATTENTION_FACE = 44;
const ATTENTION_DEPTH = 3;
const ATTENTION_ROW = ATTENTION_FACE + ATTENTION_DEPTH;
const PREVIEW_GAP = 5;
/** Pie fijo («Mostrando…» + botón 40 dp con canto 3) más su separación. */
const FOOTER_SPACE = 43 + PREVIEW_GAP;
/** Por debajo de este ancho de contenido se reducen decoraciones (sidebar desplegado). */
const COMPACT_WIDTH = 1000;
const STAGGER = 90;
const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function greeting(now: string) {
  const hour = Number(now.slice(11, 13));
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function longDate(now: string) {
  const weekday = WEEKDAYS[new Date(`${now.slice(0, 10)}T12:00:00Z`).getUTCDay()];
  return `${weekday} ${Number(now.slice(8, 10))} de ${MONTHS[Number(now.slice(5, 7)) - 1]}`;
}

/** Leyenda de la cuadrícula de asientos (cada bloque es un estudiante). */
const LEGEND = [
  { color: status.learning.base, label: 'Aprende' },
  { color: status.practicing.base, label: 'Practica' },
  { color: status.ai.base, label: 'IA' },
  { color: status.waiting.base, label: 'Espera' },
  { color: status.intervention.base, label: 'Intervención' },
  { color: colors.trackFill, label: 'Sin conexión' },
];

/** Asiento 3D (como los libros de la racha): cara del color del estado y canto debajo. */
function SeatBlock({ student }: { student: StudentRecord }) {
  const offline = student.connection !== 'ONLINE';
  const palette = status[statusMeta[student.status].color];
  return (
    <View
      accessibilityLabel={`${student.name}: ${statusMeta[student.status].label}`}
      style={styles.seat}
    >
      <View style={[styles.seatEdge, { backgroundColor: offline ? colors.border : palette.ink }]} />
      <View
        style={[styles.seatFace, { backgroundColor: offline ? colors.trackFill : palette.base }]}
      >
        <View style={styles.seatShine} />
      </View>
    </View>
  );
}

/** Filas que caben enteras sobre el pie fijo (hasta `PREVIEW_MAX`). */
function fitRows(height: number, rowHeight: number, gap: number) {
  const available = height - FOOTER_SPACE;
  if (available <= 0) return 0;
  return Math.max(0, Math.min(PREVIEW_MAX, Math.floor((available + gap) / (rowHeight + gap))));
}

/** Pie de una vista previa: «Mostrando X de N» y acceso fijo al listado completo. */
function PreviewFooter({
  accessibilityHint,
  caption,
  label,
  onPress,
}: {
  accessibilityHint: string;
  caption?: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.footer}>
      <Text numberOfLines={1} style={[styles.caption, styles.fill]}>
        {caption}
      </Text>
      <Pressable accessibilityHint={accessibilityHint} accessibilityRole="button" onPress={onPress}>
        {({ pressed }) => (
          <Raised3D
            depth={3}
            faceStyle={styles.footerButton}
            pressed={pressed}
            radius={radius.chip}
            variant="white"
          >
            <Text style={styles.link}>{label}</Text>
            <ChevronRight color={brand.blueDeep} size={16} strokeWidth={2.4} />
          </Raised3D>
        )}
      </Pressable>
    </View>
  );
}

/** Zona que mide su alto para decidir cuántas filas completas muestra. */
function Measured({ children }: { children: (height: number) => ReactNode }) {
  const [height, setHeight] = useState(0);
  return (
    <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={styles.fill}>
      {children(height)}
    </View>
  );
}

/**
 * Inicio del docente (revisión 2): tarjeta destacada + «Tu aula ahora» arriba; «Requieren
 * atención» y «Actividad reciente» en dos columnas iguales abajo. Sin scroll en ninguna tarjeta:
 * cada vista previa muestra hasta tres filas completas y un acceso al listado completo. Las
 * métricas académicas (antes «Promedio») están en Estadísticas.
 */
export function TeacherHome({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isCompact = width > 0 && width < COMPACT_WIDTH;
  const metrics = homeMetrics(api);
  // Mismo orden que la cola de Atenciones (orden demo de llegada; no define prioridad).
  const queue = pendingRequests(api.requests);
  const recent = timelineFor(api.timeline);
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  const offline = metrics.total - metrics.online;

  // Agrupados por estado (y sin conexión al final) para que los colores se lean en bloques.
  const rank = (student: StudentRecord) =>
    student.connection !== 'ONLINE' ? STATUS_ORDER.length : STATUS_ORDER.indexOf(student.status);
  const sortedSeats = [...api.students].sort((a, b) => rank(a) - rank(b));

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.screen}>
      <View style={[styles.row, styles.rowTop]}>
        <FadeIn style={styles.heroColumn}>
          <TeacherHero
            activeLabel={
              active && activeStudent ? `${activeStudent.name} · ${active.topic}` : undefined
            }
            available={api.teacher.available}
            dateLabel={`${longDate(api.now)} · Resumen operativo`}
            greeting={greeting(api.now)}
            name={api.teacher.displayName}
            intervention={metrics.intervention}
            isCompact={isCompact}
            onOpen={() => navigate('attention', { attentionsView: active ? 'active' : 'pending' })}
            onToggleAvailable={() => api.setAvailable(!api.teacher.available)}
            pending={metrics.pending}
          />
        </FadeIn>

        <FadeIn delay={STAGGER} style={styles.sideColumn}>
          <Pressable
            accessibilityHint="Abre el Aula en vivo"
            accessibilityLabel={`Tu aula ahora: ${metrics.online} de ${metrics.total} en línea`}
            accessibilityRole="button"
            onPress={() => navigate('classroom')}
            style={({ pressed }) => [styles.fill, pressed && styles.pressed]}
          >
            <Card style={[styles.card, isCompact && styles.cardTight]}>
              <CardHeader
                clay={{ kind: 'board', palette: BRAND }}
                icon={MonitorPlay}
                right={
                  <CountChip label={`/${metrics.total}`} palette={BRAND} value={metrics.online} />
                }
                title="Tu aula ahora"
              />
              <View style={styles.bigRow}>
                <Text style={styles.big}>{metrics.online}</Text>
                <Text style={styles.bigUnit}>en línea</Text>
              </View>
              <View style={styles.seats}>
                {sortedSeats.map((student) => (
                  <SeatBlock key={student.id} student={student} />
                ))}
              </View>
              <View style={styles.legend}>
                {LEGEND.map((item) => (
                  <View key={item.label} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <Text style={styles.legendText}>{item.label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.linkRow}>
                <Text style={[styles.caption, styles.fill]}>
                  {offline} sin conexión · {metrics.pending} esperan ayuda
                </Text>
                <Text style={styles.link}>Ver aula</Text>
                <ChevronRight color={brand.blueDeep} size={16} strokeWidth={2.4} />
              </View>
            </Card>
          </Pressable>
        </FadeIn>
      </View>

      <View style={[styles.row, styles.rowBottom]}>
        <FadeIn delay={STAGGER * 2} style={styles.half}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'student', palette: status.intervention }}
              icon={CircleAlert}
              right={<CountChip palette={status.intervention} value={queue.length} />}
              title="Requieren atención"
            />
            {queue.length === 0 ? (
              <PanelState
                compact
                message="Nadie espera ayuda ni requiere intervención."
                title="Todo en orden"
                visual="badge"
              />
            ) : (
              <Measured>
                {(height) => {
                  const shown = fitRows(height, ATTENTION_ROW, PREVIEW_GAP);
                  return (
                    <View style={styles.preview}>
                      {queue.slice(0, shown).map((request) => {
                        const student = studentById(api.students, request.studentId);
                        const isIntervention = request.reasonKind === 'AI_ESCALATION';
                        const tone = isIntervention ? 'NEEDS_INTERVENTION' : 'WAITING_HELP';
                        return (
                          <Pressable
                            key={request.id}
                            accessibilityHint="Abre el detalle de la solicitud"
                            accessibilityLabel={`${student?.name ?? 'Estudiante'}, ${request.topic}, ${statusMeta[tone].label}, espera ${duration(waitingMinutes(request, api.now))}`}
                            accessibilityRole="button"
                            onPress={() =>
                              navigate('attention', {
                                attentionsView: 'pending',
                                requestId: request.id,
                              })
                            }
                          >
                            {({ pressed }) => (
                              <Raised3D
                                depth={ATTENTION_DEPTH}
                                faceStyle={styles.attentionRow}
                                palette={status.intervention}
                                pressed={pressed}
                                radius={radius.chip}
                                variant={isIntervention ? 'soft' : 'white'}
                              >
                                <StudentThumb size={36} tone={statusMeta[tone].color} />
                                <View style={styles.attentionText}>
                                  <Text numberOfLines={1} style={styles.attentionName}>
                                    {student?.name ?? 'Estudiante'}
                                  </Text>
                                  <Text numberOfLines={1} style={styles.caption}>
                                    Espera {duration(waitingMinutes(request, api.now))} ·{' '}
                                    {request.topic}
                                  </Text>
                                </View>
                                <StatusChip short value={tone} />
                              </Raised3D>
                            )}
                          </Pressable>
                        );
                      })}
                      <PreviewFooter
                        accessibilityHint="Abre Atenciones en la cola de atención"
                        caption={`Mostrando ${Math.min(shown, queue.length)} de ${queue.length}`}
                        label="Ver todas"
                        onPress={() => navigate('attention', { attentionsView: 'pending' })}
                      />
                    </View>
                  );
                }}
              </Measured>
            )}
          </Card>
        </FadeIn>

        <FadeIn delay={STAGGER * 3} style={styles.half}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'clock', palette: BRAND }}
              icon={Activity}
              title="Actividad reciente"
            />
            {recent.length === 0 ? (
              <PanelState
                compact
                message="Aún no hay actividad registrada."
                title="Sin actividad"
                visual="monitor"
              />
            ) : (
              <Measured>
                {(height) => {
                  const shown = fitRows(height, ACTIVITY_ROW_HEIGHT, 0);
                  const events = recent.slice(0, shown);
                  return (
                    <View style={styles.preview}>
                      <View>
                        {events.map((event, index) => (
                          <ActivityRow
                            key={event.id}
                            event={event}
                            now={api.now}
                            rail={index < events.length - 1}
                            studentName={studentById(api.students, event.studentId)?.name}
                          />
                        ))}
                      </View>
                      <PreviewFooter
                        accessibilityHint="Abre el historial general de actividad en Estudiantes"
                        caption="Eventos académicos más recientes"
                        label="Ver actividad"
                        onPress={() => navigate('students', { studentsView: 'activity' })}
                      />
                    </View>
                  );
                }}
              </Measured>
            )}
          </Card>
        </FadeIn>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  pressed: { opacity: 0.92 },
  row: { flexDirection: 'row', gap: spacing.md },
  rowTop: { flex: 1, minHeight: 0 },
  rowBottom: { flex: 1, minHeight: 0 },
  heroColumn: { flex: 1.75, minWidth: 0 },
  sideColumn: { flex: 1, minWidth: 0 },
  half: { flex: 1, minWidth: 0 },
  card: { flex: 1, gap: 10, padding: 20 },
  // Sidebar desplegado: asientos y leyenda ocupan más filas; se compacta solo el espaciado.
  cardTight: { gap: 6, paddingVertical: 16 },
  bigRow: { alignItems: 'baseline', flexDirection: 'row', gap: spacing.sm },
  big: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 40, letterSpacing: -1 },
  bigUnit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 16 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  seat: { height: 26, width: 22 },
  seatEdge: { borderRadius: 6, bottom: 0, height: 22, left: 1, position: 'absolute', right: -1 },
  seatFace: { borderRadius: 6, height: 22, overflow: 'hidden' },
  seatShine: {
    backgroundColor: colors.surface,
    height: 7,
    left: 0,
    opacity: 0.32,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, rowGap: 4 },
  legendItem: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  legendDot: { borderRadius: 3, height: 8, width: 8 },
  legendText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 10.5 },
  linkRow: { alignItems: 'center', flexDirection: 'row', gap: 2, marginTop: 'auto' },
  link: { color: brand.blueDeep, fontFamily: fontFamily.semibold, fontSize: 13 },
  // Las filas se apilan arriba y el pie queda fijo abajo (sin hueco reservado ni scroll).
  preview: { flex: 1, gap: PREVIEW_GAP, justifyContent: 'space-between' },
  attentionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    height: ATTENTION_FACE,
    paddingHorizontal: 10,
  },
  footer: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 'auto' },
  footerButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    height: 40,
    paddingHorizontal: 14,
  },
  attentionText: { flex: 1, minWidth: 0 },
  attentionName: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
});
