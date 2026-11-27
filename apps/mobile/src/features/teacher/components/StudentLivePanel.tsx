import { ArrowRight, FlaskConical, Headset, UserRound } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Raised3D } from '@/components/Raised3D';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import type {
  HelpRequest,
  SimulableStatus,
  StudentRecord,
  TimelineEvent,
} from '../ui/portalContract';
import { formatGrade } from '../ui/selectors';
import { relativeTime } from '../ui/time';

import { ActionButton, ActionRow } from './ActionButton';
import { ConnectionTag, ModalityTag } from './Chips';
import { DetailBanner } from './DetailBanner';
import { SceneFact } from './SceneFact';
import { activityMeta, statusMeta } from './statusVisuals';
import { TimelineList } from './TimelineList';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

/**
 * Actividad que se puede simular desde el aula. «Esperando ayuda», «Requiere intervención» y
 * «En atención» no se simulan: salen de las solicitudes del store compartido.
 */
const DEMO_STATUSES: SimulableStatus[] = ['LEARNING', 'PRACTICING', 'AI_ASSISTANCE', 'IDLE'];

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
  const meta = statusMeta[student.status];
  const palette = status[meta.color];
  const activity = student.activity;
  const ActivityIcon = activity ? activityMeta[activity.kind].icon : undefined;
  const isReinforcement = student.modality === 'REINFORCEMENT';
  const exhausted = student.attempts && student.attempts.used >= student.attempts.max;
  // Con una solicitud abierta, el estado lo fija la solicitud (no se simula).
  const statusFromRequest = !!request;

  return (
    <Card style={styles.card}>
      <ScrollView contentContainerStyle={styles.scroll} nestedScrollEnabled style={styles.fill}>
        <DetailBanner
          clay={{ kind: 'student', palette }}
          height={92}
          pill={{ color: palette.ink, label: meta.label }}
          uid={`live-${student.id}`}
        />

        <View style={styles.head}>
          <Text numberOfLines={1} style={styles.name}>
            {student.name}
          </Text>
          <Text numberOfLines={1} style={styles.muted}>
            {seat}
          </Text>
          <View style={styles.chips}>
            <ModalityTag value={student.modality} />
            <ConnectionTag value={student.connection} />
            <Text style={styles.muted}>
              {student.lastActivityAt
                ? `${relativeTime(student.lastActivityAt, now)} (simulado)`
                : 'Sin actividad'}
            </Text>
          </View>
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Ahora</Text>
          <Text style={styles.topic}>
            {student.subject ?? 'Sin materia'}
            {student.topic ? ` · ${student.topic}` : ''}
          </Text>
          {activity && ActivityIcon ? (
            <Raised3D depth={3} faceStyle={styles.activity} radius={radius.chip} variant="white">
              <View style={[styles.activityIcon, { backgroundColor: brand.blueSoft }]}>
                <ActivityIcon color={brand.blueDeep} size={16} strokeWidth={2.2} />
              </View>
              <View style={styles.fill}>
                <Text numberOfLines={1} style={styles.activityText}>
                  {activity.label}
                </Text>
                {activity.kind === 'VIDEO' && activity.videoProgress !== undefined && (
                  <View style={styles.videoProgress}>
                    <ProgressBar trackColor={colors.track} value={activity.videoProgress} />
                    <Text style={styles.muted}>{activity.videoProgress} % del video</Text>
                  </View>
                )}
              </View>
            </Raised3D>
          ) : (
            <Text style={styles.muted}>Sin actividad en curso.</Text>
          )}
        </View>

        <View style={styles.facts}>
          <SceneFact
            label="Avance"
            palette={BRAND}
            value={
              isReinforcement && student.curricularProgress !== undefined
                ? `${student.curricularProgress} %`
                : 'No aplica'
            }
          />
          <SceneFact
            label="Promedio"
            palette={categories.orange}
            value={
              student.average === undefined ? 'Sin notas' : `${formatGrade(student.average)}/20`
            }
          />
          <SceneFact
            label="Intentos"
            palette={exhausted ? categories.red : categories.green}
            value={student.attempts ? `${student.attempts.used} de ${student.attempts.max}` : '—'}
          />
        </View>

        <View style={styles.block}>
          <Text style={styles.blockTitle}>Actividad reciente</Text>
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
              const option = statusMeta[value];
              const optionPalette = status[option.color];
              const isActive = value === student.status;
              return (
                <Pressable
                  key={value}
                  accessibilityLabel={`Simular estado: ${option.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: statusFromRequest, selected: isActive }}
                  disabled={statusFromRequest}
                  onPress={() => onSimulate(value)}
                  style={statusFromRequest && styles.disabled}
                >
                  {({ pressed }) => (
                    <Raised3D
                      depth={3}
                      faceStyle={styles.demoOption}
                      palette={optionPalette}
                      pressed={pressed}
                      radius={radius.pill}
                      variant={isActive ? 'soft' : 'white'}
                    >
                      <option.icon color={optionPalette.ink} size={14} strokeWidth={2.4} />
                      <Text
                        style={[styles.demoOptionText, isActive && { color: optionPalette.ink }]}
                      >
                        {option.label}
                      </Text>
                    </Raised3D>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <ActionRow>
        <ActionButton
          icon={UserRound}
          label="Expediente"
          onPress={onOpenProfile}
          style={styles.fill}
        />
        {request && (
          <ActionButton
            icon={request.status === 'ACTIVE' ? Headset : ArrowRight}
            label={request.status === 'ACTIVE' ? 'Ir al caso' : 'Ver solicitud'}
            onPress={() => onOpenRequest(request)}
            style={styles.fill}
            variant="primary"
          />
        )}
      </ActionRow>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: spacing.md, minHeight: 0, padding: 12 },
  fill: { flex: 1 },
  scroll: { gap: spacing.md, paddingBottom: spacing.sm },
  head: { gap: 4, paddingHorizontal: 6 },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 20, letterSpacing: -0.4 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  block: { gap: 8, paddingHorizontal: 6 },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  topic: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 14 },
  activity: { alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 52, padding: 10 },
  activityIcon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  activityText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  videoProgress: { gap: 4, marginTop: 6 },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 6 },
  demo: {
    borderColor: colors.border,
    borderRadius: radius.chip,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    gap: spacing.sm,
    marginHorizontal: 6,
    padding: 12,
  },
  demoHeader: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  demoTitle: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  demoOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  demoOption: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    height: 36,
    paddingHorizontal: 12,
  },
  demoOptionText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  disabled: { opacity: 0.45 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
