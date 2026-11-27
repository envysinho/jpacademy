import { ArrowRight, FlaskConical, Headset, UserRound } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { colors, fontFamily, radius, spacing, status } from '@/theme';

import type {
  HelpRequest,
  SimulableStatus,
  StudentRecord,
  TimelineEvent,
} from '../ui/portalContract';
import { formatGrade } from '../ui/selectors';
import { relativeTime } from '../ui/time';

import { ActionButton } from './ActionButton';
import { ConnectionTag, ModalityTag, StatusChip } from './Chips';
import { activityMeta, statusMeta } from './statusVisuals';
import { StudentAvatar } from './StudentAvatar';
import { TimelineList } from './TimelineList';

/**
 * Actividad que se puede simular desde el aula. «Esperando ayuda», «Requiere intervención» y
 * «En atención» no se simulan: salen de las solicitudes del store compartido.
 */
const DEMO_STATUSES: SimulableStatus[] = ['LEARNING', 'PRACTICING', 'AI_ASSISTANCE', 'IDLE'];

function Fact({ label, value, children }: { children?: ReactNode; label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.factValue}>
        {value}
      </Text>
      {children}
    </View>
  );
}

/** Detalle contextual del alumno seleccionado en el aula (solo actividad académica en la app). */
export function StudentLivePanel({
  events,
  now,
  onOpenProfile,
  onOpenRequest,
  onSimulate,
  request,
  seat,
  student,
}: {
  events: TimelineEvent[];
  now: string;
  onOpenProfile: () => void;
  onOpenRequest: (request: HelpRequest) => void;
  onSimulate: (value: SimulableStatus) => void;
  request?: HelpRequest;
  seat: string;
  student: StudentRecord;
}) {
  const activity = student.activity;
  const ActivityIcon = activity ? activityMeta[activity.kind].icon : undefined;
  const isReinforcement = student.modality === 'REINFORCEMENT';
  // Con una solicitud abierta, el estado lo fija la solicitud (no se simula).
  const statusFromRequest = !!request;

  return (
    <Card style={styles.card}>
      <ScrollView contentContainerStyle={styles.scroll} nestedScrollEnabled style={styles.fill}>
        <View style={styles.header}>
          <StudentAvatar
            initials={student.initials}
            size={52}
            tone={statusMeta[student.status].color}
          />
          <View style={styles.headerText}>
            <Text numberOfLines={1} style={styles.name}>
              {student.name}
            </Text>
            <Text numberOfLines={1} style={styles.muted}>
              {seat}
            </Text>
          </View>
        </View>

        <View style={styles.chips}>
          <StatusChip size="md" value={student.status} />
          <ModalityTag value={student.modality} />
        </View>
        <View style={styles.connectionRow}>
          <ConnectionTag value={student.connection} />
          <Text style={styles.muted}>
            {student.lastActivityAt
              ? `Última actividad: ${relativeTime(student.lastActivityAt, now).toLowerCase()} (simulada)`
              : 'Sin actividad registrada'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ahora</Text>
          <Text style={styles.topic}>
            {student.subject ?? 'Sin materia'}
            {student.topic ? ` · ${student.topic}` : ''}
          </Text>
          {activity && ActivityIcon ? (
            <View style={styles.activity}>
              <View style={styles.activityIcon}>
                <ActivityIcon color={colors.text} size={16} strokeWidth={2.2} />
              </View>
              <View style={styles.fill}>
                <Text style={styles.activityText}>{activity.label}</Text>
                {activity.kind === 'VIDEO' && activity.videoProgress !== undefined && (
                  <View style={styles.videoProgress}>
                    <ProgressBar trackColor={colors.track} value={activity.videoProgress} />
                    <Text style={styles.muted}>{activity.videoProgress} % del video</Text>
                  </View>
                )}
              </View>
            </View>
          ) : (
            <Text style={styles.muted}>Sin actividad en curso.</Text>
          )}
        </View>

        <View style={styles.facts}>
          <Fact
            label="Avance del curso"
            value={
              isReinforcement && student.curricularProgress !== undefined
                ? `${student.curricularProgress} %`
                : 'No aplica'
            }
          >
            {isReinforcement && student.curricularProgress !== undefined && (
              <ProgressBar trackColor={colors.track} value={student.curricularProgress} />
            )}
          </Fact>
          <Fact
            label="Promedio"
            value={
              student.average === undefined
                ? 'Sin evaluaciones'
                : `${formatGrade(student.average)} / 20`
            }
          />
          <Fact
            label="Intentos"
            value={student.attempts ? `${student.attempts.used} de ${student.attempts.max}` : '—'}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actividad reciente</Text>
          {events.length ? (
            <TimelineList events={events} now={now} />
          ) : (
            <Text style={styles.muted}>Sin actividad reciente.</Text>
          )}
        </View>

        <View style={styles.demo}>
          <View style={styles.demoHeader}>
            <FlaskConical color={colors.textMuted} size={14} strokeWidth={2.2} />
            <Text style={styles.demoTitle}>Control demo · no es telemetría real</Text>
          </View>
          {statusFromRequest && (
            <Text style={styles.muted}>
              El estado de ayuda viene de su solicitud; se actualiza al atenderla.
            </Text>
          )}
          <View style={styles.demoOptions}>
            {DEMO_STATUSES.map((value) => {
              const meta = statusMeta[value];
              const isActive = value === student.status;
              return (
                <Pressable
                  key={value}
                  accessibilityLabel={`Simular estado: ${meta.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: statusFromRequest, selected: isActive }}
                  disabled={statusFromRequest}
                  onPress={() => onSimulate(value)}
                  style={[
                    styles.demoOption,
                    statusFromRequest && styles.demoOptionDisabled,
                    isActive && {
                      backgroundColor: status[meta.color].soft,
                      borderColor: status[meta.color].base,
                    },
                  ]}
                >
                  <meta.icon color={status[meta.color].ink} size={14} strokeWidth={2.4} />
                  <Text style={styles.demoOptionText}>{meta.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <ActionButton
          icon={UserRound}
          label="Ver expediente"
          onPress={onOpenProfile}
          style={styles.fill}
        />
        {request && (
          <ActionButton
            icon={request.status === 'ACTIVE' ? Headset : ArrowRight}
            label={request.status === 'ACTIVE' ? 'Ir a la atención' : 'Abrir solicitud'}
            onPress={() => onOpenRequest(request)}
            style={styles.fill}
            variant="primary"
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: spacing.sm, minHeight: 0, padding: spacing.md },
  fill: { flex: 1 },
  scroll: { gap: 14, paddingBottom: spacing.sm },
  header: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  headerText: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  connectionRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  section: { gap: 6 },
  sectionTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  topic: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  activity: {
    alignItems: 'flex-start',
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: 10,
    padding: 10,
  },
  activityIcon: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  activityText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13, marginTop: 5 },
  videoProgress: { gap: 4, marginTop: 8 },
  facts: { flexDirection: 'row', gap: spacing.sm },
  fact: {
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flex: 1,
    gap: 4,
    minWidth: 0,
    padding: 10,
  },
  factLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  factValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  demo: {
    borderColor: colors.border,
    borderRadius: radius.chip,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: spacing.sm,
    padding: 10,
  },
  demoHeader: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  demoTitle: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  demoOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  demoOption: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  demoOptionDisabled: { opacity: 0.45 },
  demoOptionText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
