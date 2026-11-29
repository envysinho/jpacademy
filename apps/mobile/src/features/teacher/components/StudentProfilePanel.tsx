import {
  ArrowRight,
  ClipboardCheck,
  Headset,
  MonitorPlay,
  ThumbsUp,
  TriangleAlert,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { usePersistentState } from '../ui/moduleState';
import type { ProfileTab, TeacherNavigate } from '../ui/navigation';
import type { StudentRecord, TeacherPortalApi } from '../ui/portalContract';
import {
  formatGrade,
  openRequestFor,
  requestsFor,
  seatLabel,
  timelineFor,
  waitingMinutes,
} from '../ui/selectors';
import { dayLabel, duration, relativeTime, shortDate, timeOf } from '../ui/time';

import { ActionButton, ActionRow } from './ActionButton';
import { ConnectionTag, ModalityTag, StatusChip, Tag } from './Chips';
import { DetailBanner } from './DetailBanner';
import { PanelState } from './PanelState';
import { SceneFact } from './SceneFact';
import { SegmentedTabs } from './SegmentedTabs';
import {
  appointmentMeta,
  evaluationStatusMeta,
  modalityMeta,
  requestStatusMeta,
  statusMeta,
} from './statusVisuals';
import { TimelineList } from './TimelineList';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

function Block({
  children,
  title,
  right,
}: {
  children: ReactNode;
  right?: ReactNode;
  title: string;
}) {
  return (
    <View style={styles.block}>
      <View style={styles.blockHeader}>
        <Text style={styles.blockTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Fila 3D blanca (como el material de Tareas o las filas del ranking). */
function Row3D({
  left,
  onPress,
  right,
  subtitle,
  title,
}: {
  left?: ReactNode;
  onPress?: () => void;
  right?: ReactNode;
  subtitle: string;
  title: string;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised3D
          depth={3}
          faceStyle={styles.row}
          pressed={pressed}
          radius={radius.chip}
          variant="white"
        >
          {left}
          <View style={styles.rowBody}>
            <Text numberOfLines={1} style={styles.rowTitle}>
              {title}
            </Text>
            <Text numberOfLines={1} style={styles.muted}>
              {subtitle}
            </Text>
          </View>
          {right}
        </Raised3D>
      )}
    </Pressable>
  );
}

function ObservationBox({
  icon: Icon,
  items,
  palette,
  title,
}: {
  icon: typeof ThumbsUp;
  items: string[];
  palette: { base: string; ink: string; soft: string };
  title: string;
}) {
  return (
    <View style={[styles.observation, { backgroundColor: palette.soft }]}>
      <SoftScene base={palette.base} />
      <View style={styles.observationHeader}>
        <Icon color={palette.ink} size={16} strokeWidth={2.4} />
        <Text style={[styles.observationTitle, { color: palette.ink }]}>{title}</Text>
      </View>
      {items.length ? (
        items.map((item) => (
          <Text key={item} style={styles.body}>
            • {item}
          </Text>
        ))
      ) : (
        <Text style={styles.muted}>Sin observaciones registradas.</Text>
      )}
    </View>
  );
}

/**
 * Expediente individual en pantalla completa (revisión 2): cabecera con portada 3D, datos con
 * escena y acciones; pestañas 3D Resumen / Actividad / Notas / Atenciones debajo. Una sola
 * superficie de scroll (sin tarjetas desplazables dentro). Cambia según la modalidad.
 */
export function StudentProfilePanel({
  api,
  backBar,
  initialTab = 'summary',
  navigate,
  student,
}: {
  api: TeacherPortalApi;
  backBar?: ReactNode;
  initialTab?: ProfileTab;
  navigate: TeacherNavigate;
  student: StudentRecord;
}) {
  const [tab, setTab] = usePersistentState<ProfileTab>(
    `students.profile.${student.id}.tab`,
    initialTab,
  );
  const isReinforcement = student.modality === 'REINFORCEMENT';
  const meta = statusMeta[student.status];
  const palette = status[meta.color];
  const events = timelineFor(api.timeline, student.id);
  const evaluations = api.evaluations
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt));
  const requests = requestsFor(api.requests, student.id);
  const openRequest = openRequestFor(api.requests, student.id);
  const appointments = api.appointments
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt));
  const submitted = student.pendingTasks.filter((task) => task.status === 'SUBMITTED').length;
  const pendingTasks = student.pendingTasks.filter((task) => task.status === 'PENDING').length;

  const summary = (
    <>
      <Block title="Resumen">
        <Text style={styles.body}>{student.summary}</Text>
      </Block>
      {isReinforcement ? (
        <Block title="Avance por curso">
          {student.courses?.length ? (
            student.courses.map((course) => (
              <Raised3D
                key={course.id}
                depth={3}
                faceStyle={styles.course}
                radius={radius.chip}
                variant="white"
              >
                <CourseBanner
                  compact
                  color={course.color}
                  icon={course.icon}
                  style={styles.courseThumb}
                  uid={`tp-${course.id}`}
                />
                <View style={styles.rowBody}>
                  <View style={styles.courseHeader}>
                    <Text numberOfLines={1} style={styles.rowTitle}>
                      {course.title}
                    </Text>
                    <Text style={styles.courseValue}>{course.progress} %</Text>
                  </View>
                  <ProgressBar trackColor={colors.track} value={course.progress} />
                  <Text numberOfLines={1} style={styles.muted}>
                    {course.unitLabel ?? 'Sin unidad'} ·{' '}
                    {course.average === undefined
                      ? 'Sin calificar'
                      : `Promedio ${formatGrade(course.average)}/20`}
                  </Text>
                </View>
              </Raised3D>
            ))
          ) : (
            <Text style={styles.muted}>Sin cursos asignados.</Text>
          )}
        </Block>
      ) : (
        <>
          <View style={styles.facts}>
            <SceneFact
              label="Tareas resueltas"
              palette={categories.green}
              value={String(evaluations.length + submitted)}
            />
            <SceneFact
              label="Pendientes"
              palette={categories.orange}
              value={String(pendingTasks)}
            />
            <SceneFact
              label="Temas consultados"
              palette={BRAND}
              value={String(student.schoolTopics?.length ?? 0)}
            />
          </View>
          <Block title="Temas consultados">
            {student.schoolTopics?.length ? (
              student.schoolTopics.map((topic) => (
                <Row3D
                  key={`${topic.subject}-${topic.topic}`}
                  right={
                    <Tag
                      label={`${topic.sessions} ${topic.sessions === 1 ? 'sesión' : 'sesiones'}`}
                    />
                  }
                  subtitle={`${topic.subject} · ${relativeTime(topic.lastAt, api.now).toLowerCase()}`}
                  title={topic.topic}
                />
              ))
            ) : (
              <Text style={styles.muted}>Sin temas consultados.</Text>
            )}
          </Block>
        </>
      )}
      <Block
        right={<Text style={styles.note}>Datos de ejemplo; no son diagnósticos.</Text>}
        title="Observaciones"
      >
        <View style={styles.observations}>
          <ObservationBox
            icon={ThumbsUp}
            items={student.observations.strengths}
            palette={categories.green}
            title="Fortalezas"
          />
          <ObservationBox
            icon={TriangleAlert}
            items={student.observations.difficulties}
            palette={categories.orange}
            title="Dificultades observadas"
          />
        </View>
      </Block>
    </>
  );

  const activity = events.length ? (
    <Block title="Historial académico">
      <TimelineList events={events} now={api.now} />
    </Block>
  ) : (
    <PanelState
      compact
      message="Aún no hay actividad registrada."
      title="Sin actividad"
      visual="monitor"
    />
  );

  const tasks = (
    <>
      <Block title="Tareas sin calificar">
        {student.pendingTasks.length ? (
          student.pendingTasks.map((task) => (
            <Row3D
              key={task.id}
              right={
                <Tag
                  label={task.status === 'PENDING' ? 'Pendiente' : 'Entregada'}
                  tone={task.status === 'PENDING' ? 'waiting' : 'practicing'}
                />
              }
              subtitle={`${task.subject} · ${shortDate(task.date)}${
                task.attemptsUsed !== undefined ? ` · ${task.attemptsUsed} intentos` : ''
              }`}
              title={task.title}
            />
          ))
        ) : (
          <Text style={styles.muted}>Sin tareas pendientes.</Text>
        )}
      </Block>
      <Block title={isReinforcement ? 'Notas' : 'Notas de práctica'}>
        {!isReinforcement && (
          <Text style={styles.note}>
            Prácticas de apoyo; no son calificaciones oficiales del colegio.
          </Text>
        )}
        {evaluations.length ? (
          evaluations.map((evaluation) => {
            const evalMeta = evaluationStatusMeta[evaluation.status];
            const grade = evaluation.effectiveGrade;
            return (
              <Row3D
                key={evaluation.id}
                left={
                  <ProgressRing
                    color={
                      grade !== undefined && grade >= 11
                        ? categories.green.base
                        : categories.red.base
                    }
                    size={44}
                    strokeWidth={5}
                    trackColor={colors.track}
                    value={((grade ?? 0) / 20) * 100}
                  >
                    <Text style={styles.ringValue}>
                      {grade === undefined ? '—' : formatGrade(grade)}
                    </Text>
                  </ProgressRing>
                }
                onPress={() => navigate('evaluations', { evaluationId: evaluation.id })}
                right={<Tag label={evalMeta.label} tone={evalMeta.color} />}
                subtitle={`${evaluation.topic} · ${shortDate(evaluation.submittedAt)}`}
                title={evaluation.title}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin evaluaciones.</Text>
        )}
      </Block>
    </>
  );

  const attentions = (
    <>
      <Block title="Solicitudes y atenciones">
        {requests.length ? (
          requests.map((request) => {
            const reqMeta = requestStatusMeta(request);
            return (
              <Row3D
                key={request.id}
                onPress={() =>
                  navigate('attention', {
                    attentionsView:
                      request.status === 'ACTIVE'
                        ? 'active'
                        : request.status === 'PENDING'
                          ? 'pending'
                          : 'history',
                    requestId: request.id,
                  })
                }
                right={<Tag label={reqMeta.label} tone={reqMeta.color} />}
                subtitle={`${request.subject} · ${dayLabel(request.createdAt, api.now)} · espera ${duration(
                  waitingMinutes(request, api.now),
                )}`}
                title={request.topic}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin atenciones.</Text>
        )}
      </Block>
      <Block title="Asesorías">
        {appointments.length ? (
          appointments.map((item) => {
            const apMeta = appointmentMeta[item.status];
            return (
              <Row3D
                key={item.id}
                onPress={() =>
                  navigate('attention', { appointmentId: item.id, attentionsView: 'scheduled' })
                }
                right={<Tag label={apMeta.label} tone={apMeta.color} />}
                subtitle={`${dayLabel(item.startsAt, api.now)} · ${item.durationMin} min · ${item.subject}`}
                title={item.topic}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin asesorías programadas.</Text>
        )}
      </Block>
    </>
  );

  const content = { activity, attention: attentions, summary, tasks }[tab];

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {backBar}
      <Card style={styles.header}>
        <DetailBanner
          clay={{ kind: 'student', palette }}
          height={88}
          pill={{ color: brand.blueDeep, label: modalityMeta[student.modality].label }}
          uid={`profile-${student.id}`}
        />
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text style={styles.name}>{student.name}</Text>
            <Text style={styles.muted}>{seatLabel(student, api.classrooms)}</Text>
            <View style={styles.headTags}>
              <ModalityTag short value={student.modality} />
              <StatusChip value={student.status} />
              <ConnectionTag value={student.connection} />
            </View>
          </View>
        </View>

        <View style={styles.facts}>
          <SceneFact
            label="Promedio"
            palette={categories.orange}
            value={
              student.average === undefined ? 'Sin notas' : `${formatGrade(student.average)}/20`
            }
          />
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
            label="Última actividad"
            palette={categories.green}
            value={
              student.lastActivityAt ? relativeTime(student.lastActivityAt, api.now) : 'Sin datos'
            }
          />
        </View>

        <ActionRow>
          <ActionButton
            icon={MonitorPlay}
            label="Ver en el aula"
            onPress={() =>
              navigate('classroom', { classroomId: student.classroomId, studentId: student.id })
            }
          />
          {openRequest ? (
            <ActionButton
              icon={openRequest.status === 'ACTIVE' ? Headset : ArrowRight}
              label={openRequest.status === 'ACTIVE' ? 'Ir a la atención activa' : 'Ver solicitud'}
              onPress={() =>
                navigate(
                  'attention',
                  openRequest.status === 'ACTIVE'
                    ? { attentionsView: 'active' }
                    : { attentionsView: 'pending', requestId: openRequest.id },
                )
              }
              variant="primary"
            />
          ) : (
            evaluations.length > 0 && (
              <ActionButton
                icon={ClipboardCheck}
                label="Última evaluación"
                onPress={() => navigate('evaluations', { evaluationId: evaluations[0]?.id })}
                variant="primary"
              />
            )
          )}
        </ActionRow>
      </Card>

      <SegmentedTabs
        accessibilityLabel="Secciones del expediente"
        fill
        onChange={setTab}
        options={[
          { key: 'summary', label: 'Resumen' },
          { count: events.length, key: 'activity', label: 'Actividad' },
          { count: student.pendingTasks.length + evaluations.length, key: 'tasks', label: 'Notas' },
          { count: requests.length + appointments.length, key: 'attention', label: 'Atenciones' },
        ]}
        value={tab}
      />

      <Card style={styles.content}>{content}</Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  header: { gap: 12, padding: 12 },
  content: { gap: spacing.md, padding: spacing.md },
  fill: { flex: 1 },
  head: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 6 },
  headText: { flex: 1, gap: 2, minWidth: 0 },
  headTags: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  note: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 11,
    fontStyle: 'italic',
  },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 2 },
  block: { gap: 8 },
  blockHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  rowTitle: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  course: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 8 },
  courseThumb: { height: 56, width: 56 },
  courseHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  courseValue: {
    color: brand.blueDeep,
    fontFamily: fontFamily.bold,
    fontSize: 13,
    marginLeft: 'auto',
  },
  ringValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 12 },
  observations: { flexDirection: 'row', gap: spacing.sm },
  observation: { borderRadius: radius.chip, flex: 1, gap: 6, overflow: 'hidden', padding: 12 },
  observationHeader: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  observationTitle: { fontFamily: fontFamily.bold, fontSize: 13 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
