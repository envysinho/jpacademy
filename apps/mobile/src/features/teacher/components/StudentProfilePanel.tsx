import { ClipboardCheck, MonitorPlay } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { brand, colors, fontFamily, radius, spacing } from '@/theme';

import type { ProfileTab, TeacherNavigate } from '../ui/navigation';
import type { TeacherPortalApi, StudentRecord } from '../ui/portalContract';
import { formatGrade, requestsFor, seatLabel, timelineFor, waitingMinutes } from '../ui/selectors';
import { dayLabel, duration, relativeTime, shortDate, timeOf } from '../ui/time';

import { ActionButton } from './ActionButton';
import { ConnectionTag, ModalityTag, StatusChip, Tag } from './Chips';
import { PanelState } from './PanelState';
import { SegmentedTabs } from './SegmentedTabs';
import {
  appointmentMeta,
  evaluationStatusMeta,
  requestStatusMeta,
  statusMeta,
} from './statusVisuals';
import { StudentAvatar } from './StudentAvatar';
import { TimelineList } from './TimelineList';

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.factValue}>
        {value}
      </Text>
    </View>
  );
}

/** Fila de lista dentro del expediente (tarea, evaluación, atención, asesoría). */
function ItemRow({
  onPress,
  right,
  subtitle,
  title,
}: {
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
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
    >
      <View style={styles.itemBody}>
        <Text numberOfLines={1} style={styles.itemTitle}>
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.muted}>
          {subtitle}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

function Observations({ student }: { student: StudentRecord }) {
  const { difficulties, strengths } = student.observations;
  return (
    <Section title="Observaciones">
      <Text style={styles.note}>Datos de ejemplo identificados; no son diagnósticos.</Text>
      <View style={styles.observations}>
        <View style={styles.observationBox}>
          <Text style={styles.observationTitle}>Fortalezas</Text>
          {strengths.length ? (
            strengths.map((item) => (
              <Text key={item} style={styles.body}>
                • {item}
              </Text>
            ))
          ) : (
            <Text style={styles.muted}>Sin observaciones registradas.</Text>
          )}
        </View>
        <View style={styles.observationBox}>
          <Text style={styles.observationTitle}>Dificultades observadas</Text>
          {difficulties.length ? (
            difficulties.map((item) => (
              <Text key={item} style={styles.body}>
                • {item}
              </Text>
            ))
          ) : (
            <Text style={styles.muted}>Sin observaciones registradas.</Text>
          )}
        </View>
      </View>
    </Section>
  );
}

/**
 * Expediente individual: cabecera con datos clave y pestañas Resumen / Actividad /
 * Tareas y notas / Atenciones. La información cambia según la modalidad del alumno.
 */
export function StudentProfilePanel({
  api,
  initialTab = 'summary',
  navigate,
  student,
}: {
  api: TeacherPortalApi;
  initialTab?: ProfileTab;
  navigate: TeacherNavigate;
  student: StudentRecord;
}) {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const isReinforcement = student.modality === 'REINFORCEMENT';
  const events = timelineFor(api.timeline, student.id);
  const evaluations = api.evaluations
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt));
  const requests = requestsFor(api.requests, student.id);
  const appointments = api.appointments
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt));
  const resolvedTasks =
    evaluations.length + student.pendingTasks.filter((task) => task.status === 'SUBMITTED').length;
  const pendingTasks = student.pendingTasks.filter((task) => task.status === 'PENDING').length;

  const summary = (
    <>
      <Section title="Resumen">
        <Text style={styles.body}>{student.summary}</Text>
      </Section>
      {isReinforcement ? (
        <Section title="Avance por curso">
          {student.courses?.length ? (
            student.courses.map((course) => (
              <View key={course.id} style={styles.course}>
                <CourseBanner
                  compact
                  color={course.color}
                  icon={course.icon}
                  style={styles.courseThumb}
                  uid={`tp-${course.id}`}
                />
                <View style={styles.courseBody}>
                  <View style={styles.courseHeader}>
                    <Text numberOfLines={1} style={styles.itemTitle}>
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
              </View>
            ))
          ) : (
            <Text style={styles.muted}>Sin cursos asignados.</Text>
          )}
        </Section>
      ) : (
        <>
          <Section title="Temas consultados">
            {student.schoolTopics?.length ? (
              student.schoolTopics.map((topic) => (
                <ItemRow
                  key={`${topic.subject}-${topic.topic}`}
                  right={
                    <Tag
                      label={`${topic.sessions} ${topic.sessions === 1 ? 'sesión' : 'sesiones'}`}
                    />
                  }
                  subtitle={`${topic.subject} · última ${relativeTime(topic.lastAt, api.now).toLowerCase()}`}
                  title={topic.topic}
                />
              ))
            ) : (
              <Text style={styles.muted}>Sin temas consultados.</Text>
            )}
          </Section>
          <View style={styles.facts}>
            <Fact label="Tareas del colegio resueltas" value={String(resolvedTasks)} />
            <Fact label="Pendientes" value={String(pendingTasks)} />
            <Fact label="Avance curricular" value="No aplica" />
          </View>
        </>
      )}
      <Observations student={student} />
    </>
  );

  const activity = events.length ? (
    <Section title="Historial académico">
      <TimelineList events={events} now={api.now} />
    </Section>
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
      <Section title="Tareas sin calificar">
        {student.pendingTasks.length ? (
          student.pendingTasks.map((task) => (
            <ItemRow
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
      </Section>
      <Section title={isReinforcement ? 'Notas' : 'Notas de práctica'}>
        {!isReinforcement && (
          <Text style={styles.note}>
            Notas de prácticas de apoyo; no son calificaciones oficiales del colegio.
          </Text>
        )}
        {evaluations.length ? (
          evaluations.map((evaluation) => {
            const meta = evaluationStatusMeta[evaluation.status];
            return (
              <ItemRow
                key={evaluation.id}
                right={
                  <View style={styles.gradeColumn}>
                    <Text style={styles.grade}>
                      {evaluation.effectiveGrade === undefined
                        ? '—'
                        : formatGrade(evaluation.effectiveGrade)}
                      <Text style={styles.gradeUnit}> /20</Text>
                    </Text>
                    <Tag label={meta.label} tone={meta.color} />
                  </View>
                }
                subtitle={`${evaluation.topic} · ${shortDate(evaluation.submittedAt)}`}
                title={evaluation.title}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin evaluaciones.</Text>
        )}
        {evaluations.length > 0 && (
          <ActionButton
            icon={ClipboardCheck}
            label="Revisar en Evaluaciones"
            onPress={() => navigate('evaluations')}
            style={styles.inlineAction}
          />
        )}
      </Section>
    </>
  );

  const attentions = (
    <>
      <Section title="Solicitudes y atenciones">
        {requests.length ? (
          requests.map((request) => {
            const meta = requestStatusMeta(request);
            return (
              <ItemRow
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
                right={<Tag label={meta.label} tone={meta.color} />}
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
      </Section>
      <Section title="Asesorías">
        {appointments.length ? (
          appointments.map((item) => {
            const meta = appointmentMeta[item.status];
            return (
              <ItemRow
                key={item.id}
                onPress={() =>
                  navigate('attention', { attentionsView: 'scheduled', requestId: item.id })
                }
                right={<Tag label={meta.label} tone={meta.color} />}
                subtitle={`${dayLabel(item.startsAt, api.now)} · ${item.durationMin} min · ${item.subject}`}
                title={item.topic}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin asesorías programadas.</Text>
        )}
      </Section>
    </>
  );

  const content = { activity, attention: attentions, summary, tasks }[tab];

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <StudentAvatar
          initials={student.initials}
          size={56}
          tone={statusMeta[student.status].color}
        />
        <View style={styles.headerText}>
          <Text numberOfLines={1} style={styles.name}>
            {student.name}
          </Text>
          <Text numberOfLines={1} style={styles.muted}>
            {seatLabel(student, api.classrooms)}
          </Text>
          <View style={styles.chips}>
            <ModalityTag short={false} value={student.modality} />
            <StatusChip value={student.status} />
            <ConnectionTag value={student.connection} />
          </View>
        </View>
        <ActionButton
          icon={MonitorPlay}
          label="Ver en el aula"
          onPress={() =>
            navigate('classroom', { classroomId: student.classroomId, studentId: student.id })
          }
        />
      </View>

      <View style={styles.facts}>
        <Fact
          label="Promedio"
          value={
            student.average === undefined
              ? 'Sin evaluaciones'
              : `${formatGrade(student.average)} / 20`
          }
        />
        <Fact
          label="Avance curricular"
          value={
            isReinforcement && student.curricularProgress !== undefined
              ? `${student.curricularProgress} %`
              : 'No aplica'
          }
        />
        <Fact
          label="Última actividad"
          value={
            student.lastActivityAt ? relativeTime(student.lastActivityAt, api.now) : 'Sin datos'
          }
        />
      </View>

      <SegmentedTabs
        accessibilityLabel="Secciones del expediente"
        onChange={setTab}
        options={[
          { key: 'summary', label: 'Resumen' },
          { count: events.length, key: 'activity', label: 'Actividad' },
          {
            count: student.pendingTasks.length + evaluations.length,
            key: 'tasks',
            label: 'Tareas y notas',
          },
          { count: requests.length + appointments.length, key: 'attention', label: 'Atenciones' },
        ]}
        value={tab}
      />

      <ScrollView contentContainerStyle={styles.scroll} nestedScrollEnabled style={styles.fill}>
        {content}
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 12, minHeight: 0, padding: spacing.md },
  fill: { flex: 1 },
  scroll: { gap: spacing.md, paddingBottom: spacing.md },
  header: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  headerText: { flex: 1, gap: 2, minWidth: 0 },
  name: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 20 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  note: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    fontStyle: 'italic',
  },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  facts: { flexDirection: 'row', gap: spacing.sm },
  fact: {
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flex: 1,
    gap: 2,
    minWidth: 0,
    padding: 10,
  },
  factLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  factValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  section: { gap: spacing.sm },
  sectionTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  course: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  courseThumb: { height: 52, width: 52 },
  courseBody: { flex: 1, gap: 4, minWidth: 0 },
  courseHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  courseValue: {
    color: brand.blueDeep,
    fontFamily: fontFamily.bold,
    fontSize: 13,
    marginLeft: 'auto',
  },
  item: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: spacing.sm,
  },
  itemPressed: { backgroundColor: colors.track },
  itemBody: { flex: 1, gap: 2, minWidth: 0 },
  itemTitle: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  gradeColumn: { alignItems: 'flex-end', gap: 4 },
  grade: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  gradeUnit: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12 },
  inlineAction: { alignSelf: 'flex-start' },
  observations: { flexDirection: 'row', gap: spacing.sm },
  observationBox: {
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    flex: 1,
    gap: 6,
    padding: 12,
  },
  observationTitle: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
});
