import { Bot, GraduationCap, ThumbsUp, TriangleAlert } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { ActionButton, ActionRow } from '@/features/teacher/components/ActionButton';
import { Block } from '@/features/teacher/components/AttentionParts';
import { BackBar } from '@/features/teacher/components/BackBar';
import { ConnectionTag, ModalityTag, StatusChip, Tag } from '@/features/teacher/components/Chips';
import { DetailBanner } from '@/features/teacher/components/DetailBanner';
import { PanelState } from '@/features/teacher/components/PanelState';
import { SceneFact } from '@/features/teacher/components/SceneFact';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import {
  activityMeta,
  appointmentMeta,
  evaluationStatusMeta,
  modalityMeta,
  requestStatusMeta,
  statusMeta,
  timelineMeta,
} from '@/features/teacher/components/statusVisuals';
import { TimelineList } from '@/features/teacher/components/TimelineList';
import { usePersistentState } from '@/features/teacher/ui/moduleState';
import { formatGrade } from '@/features/teacher/ui/selectors';
import {
  dayLabel,
  duration,
  minutesBetween,
  relativeTime,
  shortDate,
  timeOf,
} from '@/features/teacher/ui/time';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { BRAND, Footnote, FreshnessTag, GradeRing, Row3D } from '../components/AdminParts';
import { useAdminPortal } from '../data/AdminPortalData';
import type { StudentFileTab } from '../ui/navigation';
import { byId, displayTitle, teacherName } from '../ui/selectors';

import type { AdminScreenProps } from './AdminPortalScreen';

/** Dato del monitoreo en vivo (etiqueta + valor). */
function LiveItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.liveItem}>
      <Text style={styles.liveLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.liveValue}>
        {value}
      </Text>
    </View>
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
 * Expediente del estudiante (vista del administrador): cabecera con portada 3D y datos clave,
 * monitoreo en vivo (solo si está conectado, con hora de actualización) y pestañas Resumen,
 * Actividad, Notas, Atenciones y Progreso. Una sola superficie de scroll. En acompañamiento
 * escolar no se muestra avance curricular: Progreso enseña tareas y temas consultados.
 */
export function AdminStudentFile({
  backLabel,
  navigate,
  onBack,
  params,
  studentId,
}: AdminScreenProps & { studentId: string }) {
  const api = useAdminPortal();
  const student = byId(api.students, studentId);
  const [tab, setTab] = usePersistentState<StudentFileTab>(
    `students.file.${studentId}.tab`,
    params.studentFileTab ?? 'summary',
  );
  const back = <BackBar label={backLabel ?? 'Volver a Estudiantes'} onBack={onBack} />;

  if (!student) {
    return (
      <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
        {back}
        <Card>
          <PanelState
            message="El estudiante no existe."
            title="Expediente no disponible"
            visual="student"
          />
        </Card>
      </ScrollView>
    );
  }

  const isReinforcement = student.modality === 'REINFORCEMENT';
  const meta = statusMeta[student.status];
  const palette = status[meta.color];
  const teacher = byId(api.teachers, student.teacherId);
  const events = api.timeline
    .filter((event) => event.studentId === student.id)
    .sort((a, b) => timeOf(b.at) - timeOf(a.at));
  const evaluations = api.evaluations
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt));
  const requests = api.requests
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
  const appointments = api.appointments
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => timeOf(b.startsAt) - timeOf(a.startsAt));
  const openRequests = requests.filter((item) => item.status !== 'RESOLVED');
  const online = student.connection === 'ONLINE';
  const submitted = student.pendingTasks.filter((task) => task.status === 'SUBMITTED').length;
  const pendingTasks = student.pendingTasks.filter((task) => task.status === 'PENDING').length;

  const resourceUse = (['VIDEO', 'SEARCH', 'RESOURCE', 'AI'] as const).map((kind) => ({
    kind,
    label: timelineMeta[kind].label,
    value: events.filter((event) => event.kind === kind).length,
  }));

  const aiState =
    student.status === 'AI_ASSISTANCE'
      ? 'Conversando con el asistente'
      : openRequests.some((item) => item.reasonKind === 'AI_ESCALATION')
        ? 'La IA escaló el caso a un docente'
        : 'Sin interacción activa';

  const summary = (
    <>
      <Block title="Resumen">
        <Text style={styles.body}>{student.summary}</Text>
      </Block>
      <View style={styles.facts}>
        <SceneFact label="Modalidad" palette={BRAND} value={modalityMeta[student.modality].short} />
        <SceneFact label="Estado" palette={palette} value={meta.label} />
        <SceneFact
          label="Promedio"
          palette={categories.orange}
          value={
            student.average === undefined
              ? 'Sin notas'
              : `${formatGrade(Math.round(student.average * 10) / 10)}/20`
          }
        />
      </View>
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

  const activity = (
    <>
      <Block right={<FreshnessTag kind="history" now={api.now} />} title="Uso de recursos">
        <View style={styles.facts}>
          {resourceUse.map((item) => (
            <SceneFact
              key={item.kind}
              label={item.label}
              palette={status[timelineMeta[item.kind].color]}
              value={String(item.value)}
            />
          ))}
        </View>
      </Block>
      {!isReinforcement && student.schoolTopics?.length ? (
        <Block title="Temas consultados">
          {student.schoolTopics.map((topic) => (
            <Row3D
              key={`${topic.subject}-${topic.topic}`}
              right={
                <Tag label={`${topic.sessions} ${topic.sessions === 1 ? 'sesión' : 'sesiones'}`} />
              }
              subtitle={`${topic.subject} · ${relativeTime(topic.lastAt, api.now).toLowerCase()}`}
              title={topic.topic}
            />
          ))}
        </Block>
      ) : null}
      {events.length ? (
        <Block title="Actividad reciente">
          <TimelineList events={events} now={api.now} />
        </Block>
      ) : (
        <PanelState
          compact
          message="Aún no hay actividad registrada."
          title="Sin actividad"
          visual="monitor"
        />
      )}
    </>
  );

  const grades = (
    <Block title={isReinforcement ? 'Calificaciones' : 'Notas de práctica'}>
      {!isReinforcement && (
        <Text style={styles.note}>
          Prácticas de apoyo; no son calificaciones oficiales del colegio.
        </Text>
      )}
      {evaluations.length ? (
        evaluations.map((evaluation) => {
          const evalMeta = evaluationStatusMeta[evaluation.status];
          return (
            <Row3D
              key={evaluation.id}
              left={<GradeRing value={evaluation.effectiveGrade} />}
              onPress={() => navigate('evaluations', { evaluationId: evaluation.id })}
              right={<Tag icon={evalMeta.icon} label={evalMeta.short} tone={evalMeta.color} />}
              subtitle={`${evaluation.topic} · ${shortDate(evaluation.submittedAt)}`}
              title={displayTitle(evaluation)}
            />
          );
        })
      ) : (
        <Text style={styles.muted}>Sin evaluaciones.</Text>
      )}
    </Block>
  );

  const attentions = (
    <>
      <View style={styles.facts}>
        <SceneFact label="Solicitudes" palette={BRAND} value={String(requests.length)} />
        <SceneFact
          label="Atendidas"
          palette={categories.green}
          value={String(requests.filter((item) => item.status === 'RESOLVED').length)}
        />
        <SceneFact
          label="Pendientes"
          palette={categories.orange}
          value={String(openRequests.length)}
        />
      </View>
      <Block title="Solicitudes de ayuda">
        {requests.length ? (
          requests.map((request) => {
            const reqMeta = requestStatusMeta(request);
            const wait = request.startedAt
              ? minutesBetween(request.createdAt, request.startedAt)
              : minutesBetween(request.createdAt, api.now);
            return (
              <Row3D
                key={request.id}
                onPress={() => navigate('attention', { requestId: request.id })}
                right={<Tag label={reqMeta.label} tone={reqMeta.color} />}
                subtitle={`${request.subject} · ${dayLabel(request.createdAt, api.now)} · espera ${duration(wait)} · ${teacherName(api.teachers, request.teacherId ?? student.teacherId)}`}
                title={request.topic}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin solicitudes.</Text>
        )}
      </Block>
      <Block title="Asesorías">
        {appointments.length ? (
          appointments.map((item) => {
            const apMeta = appointmentMeta[item.status];
            return (
              <Row3D
                key={item.id}
                onPress={() => navigate('attention', { appointmentId: item.id })}
                right={<Tag label={apMeta.label} tone={apMeta.color} />}
                subtitle={`${dayLabel(item.startsAt, api.now)} · ${item.durationMin} min · ${item.subject}`}
                title={item.topic}
              />
            );
          })
        ) : (
          <Text style={styles.muted}>Sin asesorías.</Text>
        )}
      </Block>
    </>
  );

  const progress = isReinforcement ? (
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
              uid={`ad-${course.id}`}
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
                {course.unitLabel ?? 'Sin unidad'}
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
        <SceneFact label="Pendientes" palette={categories.orange} value={String(pendingTasks)} />
        <SceneFact
          label="Temas consultados"
          palette={BRAND}
          value={String(student.schoolTopics?.length ?? 0)}
        />
      </View>
      <Block title="Tareas del colegio">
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
              subtitle={`${task.subject} · ${shortDate(task.date)}`}
              title={task.title}
            />
          ))
        ) : (
          <Text style={styles.muted}>Sin tareas pendientes.</Text>
        )}
      </Block>
      <Footnote>
        Acompañamiento escolar: no hay avance curricular; se siguen tareas resueltas, pendientes y
        temas consultados.
      </Footnote>
    </>
  );

  const content = { activity, attention: attentions, grades, progress, summary }[tab];
  const activityLabel = student.activity
    ? `${activityMeta[student.activity.kind].label}: ${student.activity.label}`
    : 'Sin actividad en curso';

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          clay={{ kind: 'student', palette }}
          height={88}
          pill={{ color: brand.blueDeep, label: modalityMeta[student.modality].label }}
          uid={`adm-${student.id}`}
        />
        <View style={styles.headText}>
          <Text style={styles.name}>{student.name}</Text>
          <Text style={styles.muted}>Código interno: {student.id.toUpperCase()}</Text>
          <View style={styles.headTags}>
            <ModalityTag value={student.modality} />
            <StatusChip value={student.status} />
            <ConnectionTag value={student.connection} />
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact
            label="Docente asignado"
            palette={categories.red}
            value={teacher?.name ?? 'Sin asignar'}
          />
          <SceneFact
            label={isReinforcement ? 'Avance curricular' : 'Tareas pendientes'}
            palette={BRAND}
            value={
              isReinforcement
                ? student.curricularProgress === undefined
                  ? 'Sin datos'
                  : `${student.curricularProgress} %`
                : String(pendingTasks)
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
          {teacher ? (
            <ActionButton
              icon={GraduationCap}
              label="Ver docente"
              onPress={() => navigate('teachers', { teacherId: teacher.id })}
            />
          ) : (
            <ActionButton
              disabled
              icon={GraduationCap}
              label="Asignar docente (pendiente)"
              onPress={() => undefined}
            />
          )}
          <ActionButton
            icon={Bot}
            label="Consumo de IA"
            onPress={() => navigate('ai', { aiStudentId: student.id, aiView: 'students' })}
            variant="primary"
          />
        </ActionRow>
      </Card>

      <Card style={styles.live}>
        <View style={styles.liveHeader}>
          <Text style={styles.blockTitle}>Monitoreo en vivo</Text>
          <FreshnessTag kind={online ? 'live' : 'history'} now={api.now} />
        </View>
        {online ? (
          <View style={styles.liveGrid}>
            <LiveItem label="Conexión" value="En línea" />
            <LiveItem label="Actividad actual" value={activityLabel} />
            <LiveItem label="Tema o tarea" value={student.topic ?? 'Sin tema'} />
            <LiveItem label="Asistente IA" value={aiState} />
            <LiveItem
              label="Solicitudes de ayuda"
              value={
                openRequests.length
                  ? `${openRequests.length} abierta${openRequests.length === 1 ? '' : 's'}`
                  : 'Ninguna'
              }
            />
          </View>
        ) : (
          <Text style={styles.body}>
            Sin conexión. Último registro:{' '}
            {student.lastActivityAt
              ? relativeTime(student.lastActivityAt, api.now).toLowerCase()
              : 'sin datos'}
            . Abajo se muestra solo información histórica.
          </Text>
        )}
      </Card>

      <SegmentedTabs
        accessibilityLabel="Secciones del expediente"
        fill
        onChange={setTab}
        options={[
          { key: 'summary', label: 'Resumen' },
          { count: events.length, key: 'activity', label: 'Actividad' },
          { count: evaluations.length, key: 'grades', label: 'Notas' },
          { count: requests.length + appointments.length, key: 'attention', label: 'Atenciones' },
          { key: 'progress', label: 'Progreso' },
        ]}
        value={tab}
      />
      <Card style={styles.content}>{content}</Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1 },
  header: { gap: 12, padding: 12 },
  headText: { gap: 2, paddingHorizontal: 6 },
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
  content: { gap: spacing.md, padding: spacing.md },
  live: { gap: 12, padding: spacing.md },
  liveHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  liveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  liveItem: {
    backgroundColor: colors.track,
    borderRadius: radius.chip,
    flexBasis: '18%',
    flexGrow: 1,
    gap: 2,
    minWidth: 150,
    padding: 10,
  },
  liveLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11.5 },
  liveValue: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  observations: { flexDirection: 'row', gap: spacing.sm },
  observation: { borderRadius: radius.chip, flex: 1, gap: 6, overflow: 'hidden', padding: 12 },
  observationHeader: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  observationTitle: { fontFamily: fontFamily.bold, fontSize: 13 },
  course: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 8 },
  courseThumb: { height: 56, width: 56 },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  courseHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  rowTitle: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  courseValue: {
    color: brand.blueDeep,
    fontFamily: fontFamily.bold,
    fontSize: 13,
    marginLeft: 'auto',
  },
});
