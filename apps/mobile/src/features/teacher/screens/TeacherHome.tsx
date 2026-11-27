import {
  Activity,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Hand,
  Headset,
  Wifi,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { FadeIn } from '@/components/FadeIn';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton } from '../components/ActionButton';
import { DemoTag, StatusChip } from '../components/Chips';
import { MetricTile } from '../components/MetricTile';
import { PanelState } from '../components/PanelState';
import { ScreenHeader } from '../components/ScreenHeader';
import { modalityMeta, statusMeta } from '../components/statusVisuals';
import { StudentRow } from '../components/StudentRow';
import { TimelineList } from '../components/TimelineList';
import type { TeacherNavigate } from '../ui/navigation';
import {
  formatGrade,
  homeMetrics,
  openRequestFor,
  studentsNeedingAttention,
  timelineFor,
} from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { relativeTime } from '../ui/time';

const NARROW_WIDTH = 760;
const STAGGER = 70;
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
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
  const label = `${weekday} ${Number(now.slice(8, 10))} de ${MONTHS[Number(now.slice(5, 7)) - 1]}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Disponibilidad simulada del docente (no afecta a la asignación real). */
function AvailabilityToggle({ available, onToggle }: { available: boolean; onToggle: () => void }) {
  return (
    <Pressable
      accessibilityLabel={`Disponibilidad simulada: ${available ? 'disponible' : 'no disponible'}`}
      accessibilityRole="switch"
      accessibilityState={{ checked: available }}
      onPress={onToggle}
      style={({ pressed }) => [styles.availability, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.availabilityDot,
          { backgroundColor: available ? status.learning.base : status.idle.base },
        ]}
      />
      <Text style={styles.availabilityText}>{available ? 'Disponible' : 'No disponible'}</Text>
    </Pressable>
  );
}

/** Inicio del docente: resumen operativo accionable (no gráficas decorativas). */
export function TeacherHome({ navigate }: { navigate: TeacherNavigate }) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const metrics = homeMetrics(api);
  const attention = studentsNeedingAttention(api.students);
  const recent = timelineFor(api.timeline).slice(0, 14);

  const tiles = [
    {
      caption: `de ${metrics.total} estudiantes`,
      icon: Wifi,
      key: 'online',
      label: 'Conectados',
      onPress: () => navigate('classroom'),
      tone: undefined,
      value: metrics.online,
    },
    {
      caption: 'Ver en Atenciones',
      icon: Hand,
      key: 'pending',
      label: 'Solicitudes pendientes',
      onPress: () => navigate('attention', { attentionsView: 'pending' }),
      tone: 'waiting' as const,
      value: metrics.pending,
    },
    {
      caption: 'Ver estudiantes',
      icon: CircleAlert,
      key: 'intervention',
      label: 'Requieren intervención',
      onPress: () => navigate('students', { studentsFilter: 'attention' }),
      tone: 'intervention' as const,
      value: metrics.intervention,
    },
    {
      caption:
        metrics.average === undefined
          ? 'Sin evaluaciones'
          : `Sobre 20 · ${metrics.gradedCount} evaluados`,
      icon: ClipboardCheck,
      key: 'average',
      label: 'Promedio del grupo',
      onPress: () => navigate('students'),
      tone: undefined,
      value: metrics.average === undefined ? '—' : formatGrade(metrics.average),
    },
  ];

  const attentionCard = (
    <Card style={[styles.card, !isNarrow && styles.fill]}>
      <CardHeader
        icon={CircleAlert}
        right={<Text style={styles.count}>{attention.length}</Text>}
        title="Requieren atención"
      />
      {attention.length === 0 ? (
        <PanelState
          compact
          message="Ningún estudiante espera ayuda ni requiere intervención."
          title="Todo en orden"
          visual="badge"
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          nestedScrollEnabled
          style={!isNarrow && styles.fill}
        >
          {attention.map((student) => {
            const request = openRequestFor(api.requests, student.id);
            const meta = statusMeta[student.status];
            return (
              <StudentRow
                key={student.id}
                accessibilityLabel={`${student.name}, ${meta.label}`}
                initials={student.initials}
                meta={
                  <View style={styles.rowMeta}>
                    <StatusChip value={student.status} />
                    {student.lastActivityAt && (
                      <Text style={styles.muted}>
                        {relativeTime(student.lastActivityAt, api.now)}
                      </Text>
                    )}
                  </View>
                }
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
                right={
                  <View style={styles.rowRight}>
                    <Text style={styles.rowAction}>
                      {request ? 'Ver solicitud' : 'Ver en el aula'}
                    </Text>
                    <ChevronRight color={colors.textMuted} size={16} strokeWidth={2.4} />
                  </View>
                }
                subtitle={`${modalityMeta[student.modality].short} · ${student.subject ?? 'Sin materia'}${
                  student.topic ? ` · ${student.topic}` : ''
                }`}
                title={student.name}
                tone={meta.color}
              />
            );
          })}
        </ScrollView>
      )}
    </Card>
  );

  const activityCard = (
    <Card style={[styles.card, !isNarrow && styles.fill]}>
      <CardHeader icon={Activity} title="Actividad reciente del aula" />
      {recent.length === 0 ? (
        <PanelState
          compact
          message="Aún no hay actividad hoy."
          title="Sin actividad"
          visual="monitor"
        />
      ) : (
        <ScrollView nestedScrollEnabled style={!isNarrow && styles.fill}>
          <TimelineList events={recent} now={api.now} students={api.students} />
        </ScrollView>
      )}
    </Card>
  );

  // Sin atención activa: acceso directo a pendientes (con atención activa, la barra azul ya la muestra).
  const noActive = !api.activeRequest && (
    <View style={styles.noActive}>
      <View style={styles.noActiveIcon}>
        <Headset color={colors.textMuted} size={18} strokeWidth={2.2} />
      </View>
      <Text style={styles.noActiveText}>
        Sin atención activa
        {metrics.pending > 0 ? ` · ${metrics.pending} solicitudes esperan` : ''}
      </Text>
      {metrics.pending > 0 && (
        <ActionButton
          label="Ver pendientes"
          onPress={() => navigate('attention', { attentionsView: 'pending' })}
        />
      )}
    </View>
  );

  const body = (
    <>
      <ScreenHeader
        right={
          <>
            <AvailabilityToggle
              available={api.teacher.available}
              onToggle={() => api.setAvailable(!api.teacher.available)}
            />
            <DemoTag label="Entorno demo" />
          </>
        }
        subtitle={`${longDate(api.now)} · Resumen operativo`}
        title={`${greeting(api.now)}, ${api.teacher.displayName}`}
      />
      <View style={[styles.row, isNarrow && styles.wrap]}>
        {tiles.map(({ key, ...tile }, index) => (
          <FadeIn key={key} delay={STAGGER * index} style={[styles.fill, isNarrow && styles.half]}>
            <MetricTile {...tile} />
          </FadeIn>
        ))}
      </View>
      {noActive}
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn delay={STAGGER * 4} style={[styles.leftColumn, isNarrow && styles.full]}>
          {attentionCard}
        </FadeIn>
        <FadeIn delay={STAGGER * 5} style={[styles.rightColumn, isNarrow && styles.full]}>
          {activityCard}
        </FadeIn>
      </View>
    </>
  );

  return isNarrow ? (
    <ScrollView
      contentContainerStyle={styles.screen}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {body}
    </ScrollView>
  ) : (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.screen, styles.fill]}
    >
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0 },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  leftColumn: { flex: 1.1, minWidth: 0 },
  rightColumn: { flex: 1, minWidth: 0 },
  card: { gap: spacing.sm, padding: spacing.md },
  list: { gap: 2 },
  count: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 14 },
  rowMeta: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 2 },
  rowRight: { alignItems: 'center', flexDirection: 'row', gap: 2 },
  rowAction: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  availability: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    height: 40,
    paddingHorizontal: 14,
  },
  availabilityDot: { borderRadius: radius.pill, height: 10, width: 10 },
  availabilityText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  pressed: { opacity: 0.8 },
  noActive: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  noActiveIcon: {
    alignItems: 'center',
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  noActiveText: { color: colors.text, flex: 1, fontFamily: fontFamily.medium, fontSize: 14 },
});
