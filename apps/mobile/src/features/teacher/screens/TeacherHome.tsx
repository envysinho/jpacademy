import {
  Activity,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  MonitorPlay,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { StatusChip } from '../components/Chips';
import { CountChip } from '../components/CountChip';
import { PanelState } from '../components/PanelState';
import { STATUS_ORDER, statusMeta } from '../components/statusVisuals';
import { StudentThumb } from '../components/StudentThumb';
import { TeacherHero } from '../components/TeacherHero';
import { TimelineList } from '../components/TimelineList';
import type { TeacherNavigate } from '../ui/navigation';
import type { StudentRecord } from '../ui/portalContract';
import {
  formatGrade,
  homeMetrics,
  openRequestFor,
  studentById,
  studentsNeedingAttention,
  timelineFor,
} from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { relativeTime } from '../ui/time';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const GOLD = categories.orange;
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

/** Inicio del docente: tarjeta destacada + aula, atención, actividad y promedio (sin scroll). */
export function TeacherHome({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isCompact = width > 0 && width < COMPACT_WIDTH;
  const metrics = homeMetrics(api);
  const attention = studentsNeedingAttention(api.students);
  const recent = timelineFor(api.timeline).slice(0, 12);
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  const offline = metrics.total - metrics.online;

  // Distribución de notas vigentes (evaluaciones del store compartido).
  const grades = api.evaluations
    .map((item) => item.effectiveGrade)
    .filter((value): value is number => value !== undefined);
  const buckets = [
    { label: '0–10', max: 10.99, min: 0 },
    { label: '11–13', max: 13.99, min: 11 },
    { label: '14–16', max: 16.99, min: 14 },
    { label: '17–20', max: 20, min: 17 },
  ].map((bucket) => ({
    ...bucket,
    count: grades.filter((value) => value >= bucket.min && value <= bucket.max).length,
  }));
  const maxBucket = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const topBucket = buckets.findIndex((bucket) => bucket.count === maxBucket);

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
            <Card style={styles.card}>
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
        <FadeIn delay={STAGGER * 2} style={styles.attentionColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'student', palette: status.intervention }}
              icon={CircleAlert}
              right={<CountChip palette={status.intervention} value={attention.length} />}
              title="Requieren atención"
            />
            {attention.length === 0 ? (
              <PanelState
                compact
                message="Nadie espera ayuda ni requiere intervención."
                title="Todo en orden"
                visual="badge"
              />
            ) : (
              <ScrollView
                contentContainerStyle={styles.list}
                nestedScrollEnabled
                style={styles.fill}
              >
                {attention.map((student) => {
                  const request = openRequestFor(api.requests, student.id);
                  const meta = statusMeta[student.status];
                  const isIntervention = student.status === 'NEEDS_INTERVENTION';
                  return (
                    <Pressable
                      key={student.id}
                      accessibilityLabel={`${student.name}, ${meta.label}. Ver solicitud`}
                      accessibilityRole="button"
                      onPress={() =>
                        request
                          ? navigate('attention', {
                              attentionsView: request.status === 'ACTIVE' ? 'active' : 'pending',
                              requestId: request.id,
                            })
                          : navigate('classroom', {
                              classroomId: student.classroomId,
                              studentId: student.id,
                            })
                      }
                    >
                      {({ pressed }) => (
                        <Raised3D
                          depth={3}
                          faceStyle={styles.attentionRow}
                          palette={status.intervention}
                          pressed={pressed}
                          radius={radius.chip}
                          variant={isIntervention ? 'soft' : 'white'}
                        >
                          <StudentThumb size={40} tone={meta.color} />
                          <View style={styles.attentionText}>
                            <Text numberOfLines={1} style={styles.attentionName}>
                              {student.name}
                            </Text>
                            <Text numberOfLines={1} style={styles.caption}>
                              {student.topic ?? student.subject ?? 'Sin tema'}
                              {student.lastActivityAt
                                ? ` · ${relativeTime(student.lastActivityAt, api.now).toLowerCase()}`
                                : ''}
                            </Text>
                          </View>
                          <StatusChip short value={student.status} />
                        </Raised3D>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </Card>
        </FadeIn>

        <FadeIn delay={STAGGER * 3} style={styles.activityColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'clock', palette: BRAND }}
              icon={Activity}
              title="Actividad reciente"
            />
            {recent.length === 0 ? (
              <PanelState
                compact
                message="Aún no hay actividad hoy."
                title="Sin actividad"
                visual="monitor"
              />
            ) : (
              <ScrollView nestedScrollEnabled style={styles.fill}>
                <TimelineList events={recent} now={api.now} students={api.students} />
              </ScrollView>
            )}
          </Card>
        </FadeIn>

        <FadeIn
          delay={STAGGER * 4}
          style={[styles.averageColumn, isCompact && styles.averageCompact]}
        >
          <Pressable
            accessibilityHint="Abre Estadísticas"
            accessibilityLabel={`Promedio del grupo: ${
              metrics.average === undefined ? 'sin evaluaciones' : formatGrade(metrics.average)
            } sobre 20`}
            accessibilityRole="button"
            onPress={() => navigate('statistics')}
            style={({ pressed }) => [styles.fill, pressed && styles.pressed]}
          >
            <Card style={styles.card}>
              <CardHeader
                clay={{ kind: 'trophy', palette: GOLD }}
                icon={ClipboardCheck}
                title="Promedio"
              />
              <View style={styles.bigRow}>
                <Text style={styles.big}>
                  {metrics.average === undefined ? '—' : formatGrade(metrics.average)}
                </Text>
                <Text style={styles.bigUnit}>/20</Text>
              </View>
              <Text numberOfLines={2} style={styles.caption}>
                {metrics.gradedCount} de {metrics.total} con evaluaciones
              </Text>
              <View style={styles.bars}>
                {buckets.map((bucket, index) => {
                  const isTop = index === topBucket;
                  return (
                    <View key={bucket.label} style={styles.barColumn}>
                      <Text style={styles.barValue}>{bucket.count}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barEdge,
                            isTop && styles.barEdgeTop,
                            { height: `${Math.max(8, (bucket.count / maxBucket) * 100)}%` },
                          ]}
                        >
                          <View style={[styles.barFace, isTop && styles.barFaceTop]} />
                        </View>
                      </View>
                      <Text style={[styles.barLabel, isTop && styles.barLabelTop]}>
                        {bucket.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </Card>
          </Pressable>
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
  rowTop: { flex: 1.05, minHeight: 0 },
  rowBottom: { flex: 0.95, minHeight: 0 },
  heroColumn: { flex: 1.75, minWidth: 0 },
  sideColumn: { flex: 1, minWidth: 0 },
  attentionColumn: { flex: 1.2, minWidth: 0 },
  activityColumn: { flex: 1, minWidth: 0 },
  averageColumn: { flex: 0.78, minWidth: 0 },
  averageCompact: { flex: 0.72 },
  card: { flex: 1, gap: 10, padding: 20 },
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
  list: { gap: 8, paddingBottom: 4 },
  attentionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  attentionText: { flex: 1, minWidth: 0 },
  attentionName: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  bars: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 0 },
  barColumn: { alignItems: 'center', flex: 1, gap: 4 },
  barValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 12 },
  barTrack: { flex: 1, justifyContent: 'flex-end', width: '78%' },
  barEdge: { backgroundColor: colors.trackFill, borderRadius: 8, paddingBottom: 4 },
  barEdgeTop: { backgroundColor: categories.orange.ink },
  barFace: { backgroundColor: categories.orange.soft, borderRadius: 8, flex: 1 },
  barFaceTop: { backgroundColor: categories.orange.base },
  barLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  barLabelTop: { color: colors.text, fontFamily: fontFamily.semibold },
});
