import {
  CalendarClock,
  CircleCheck,
  GraduationCap,
  Hand,
  Headset,
  UserRound,
} from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ActionButton, ActionRow } from '@/features/teacher/components/ActionButton';
import {
  AiConversation,
  Block,
  EvidenceBlock,
  Quote,
  TaskBlock,
} from '@/features/teacher/components/AttentionParts';
import { BackBar } from '@/features/teacher/components/BackBar';
import { ModalityTag, Tag } from '@/features/teacher/components/Chips';
import { DetailBanner } from '@/features/teacher/components/DetailBanner';
import { Notice } from '@/features/teacher/components/Notice';
import { PanelState } from '@/features/teacher/components/PanelState';
import { SceneFact } from '@/features/teacher/components/SceneFact';
import {
  appointmentMeta,
  reasonMeta,
  requestStatusMeta,
} from '@/features/teacher/components/statusVisuals';
import { subjectVisual } from '@/features/teacher/components/subjectVisuals';
import { clock, dayLabel, duration, minutesBetween, timeOf } from '@/features/teacher/ui/time';
import { categories, colors, fontFamily, spacing, status } from '@/theme';

import { BRAND, Row3D } from '../components/AdminParts';
import { useAdminPortal } from '../data/AdminPortalData';
import { byId, responsibleOf, teacherName } from '../ui/selectors';

import type { AdminScreenProps } from './AdminPortalScreen';

function NotFound({ back, message }: { back: React.ReactNode; message: string }) {
  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card>
        <PanelState message={message} title="No disponible" visual="headset" />
      </Card>
    </ScrollView>
  );
}

/** Paso del seguimiento (llegada → inicio → cierre). */
function Step({
  done,
  icon: Icon,
  label,
  value,
}: {
  done: boolean;
  icon: typeof Hand;
  label: string;
  value: string;
}) {
  const palette = done ? status.learning : status.idle;
  return (
    <View style={styles.step}>
      <View style={[styles.stepIcon, { backgroundColor: palette.soft }]}>
        <Icon color={palette.ink} size={16} strokeWidth={2.4} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.stepLabel}>{label}</Text>
        <Text style={styles.muted}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Detalle de una solicitud (vista del administrador): datos del caso, seguimiento y contexto
 * (tarea, evidencias, conversación con la IA). Solo lectura: asignar, reasignar, tomar o cerrar
 * atenciones queda pendiente de definir.
 */
export function AdminRequestDetail({
  backLabel,
  navigate,
  onBack,
  requestId,
}: AdminScreenProps & { requestId: string }) {
  const api = useAdminPortal();
  const request = api.requests.find((item) => item.id === requestId);
  const back = <BackBar label={backLabel ?? 'Volver a Atenciones'} onBack={onBack} />;
  if (!request) return <NotFound back={back} message="La solicitud no existe." />;

  const student = byId(api.students, request.studentId);
  const responsible = responsibleOf(request, api.students);
  const teacher = byId(api.teachers, responsible);
  const meta = requestStatusMeta(request);
  const reason = reasonMeta[request.reasonKind];
  const wait = minutesBetween(request.createdAt, request.startedAt ?? api.now);
  const length = request.startedAt
    ? minutesBetween(request.startedAt, request.resolvedAt ?? api.now)
    : undefined;
  const history = api.requests
    .filter((item) => item.studentId === request.studentId && item.id !== request.id)
    .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));

  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          course={subjectVisual(request.subject)}
          height={96}
          pill={{ color: status[meta.color].ink, label: meta.label }}
          uid={`adr-${request.id}`}
        />
        <View style={styles.headText}>
          <Text style={styles.title}>{request.topic}</Text>
          <View style={styles.chips}>
            <Text style={styles.strong}>{student?.name ?? 'Estudiante'}</Text>
            {student && <ModalityTag value={student.modality} />}
            <Tag icon={reason.icon} label={reason.label} tone={reason.color} />
            <Tag
              icon={CalendarClock}
              label={`${dayLabel(request.createdAt, api.now)}, ${clock(request.createdAt)}`}
            />
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact
            label={request.teacherId ? 'Docente que atiende' : 'Docente asignado'}
            palette={teacher ? categories.red : status.intervention}
            value={teacher?.name ?? 'Sin docente'}
          />
          <SceneFact
            label={request.startedAt ? 'Esperó' : 'Espera actual'}
            palette={categories.orange}
            value={duration(wait)}
          />
          <SceneFact
            label="Tiempo de atención"
            palette={status.attention}
            value={length === undefined ? 'Sin iniciar' : duration(length)}
          />
        </View>
        <ActionRow>
          {student && (
            <ActionButton
              icon={UserRound}
              label="Expediente del estudiante"
              onPress={() => navigate('students', { studentId: student.id })}
            />
          )}
          {teacher ? (
            <ActionButton
              icon={GraduationCap}
              label="Expediente del docente"
              onPress={() => navigate('teachers', { teacherId: teacher.id })}
              variant="primary"
            />
          ) : (
            <ActionButton
              disabled
              icon={GraduationCap}
              label="Asignar docente (pendiente)"
              onPress={() => undefined}
            />
          )}
        </ActionRow>
      </Card>

      <Notice tone="practicing">
        Vista de supervisión. Asignar, reasignar, tomar o cerrar atenciones desde el panel de
        administrador está pendiente de definir.
      </Notice>

      <Card style={styles.section}>
        <Block title="Motivo de la solicitud">
          <Quote>{request.reasonText}</Quote>
        </Block>
        <Block title="Seguimiento">
          <Step
            done
            icon={Hand}
            label="Solicitud recibida"
            value={`${dayLabel(request.createdAt, api.now)}, ${clock(request.createdAt)}`}
          />
          <Step
            done={Boolean(request.startedAt)}
            icon={Headset}
            label={
              request.startedAt
                ? `Atención iniciada por ${teacherName(api.teachers, request.teacherId)}`
                : 'Aún sin iniciar'
            }
            value={
              request.startedAt
                ? `${clock(request.startedAt)} · tras ${duration(wait)} de espera`
                : `Espera ${duration(wait)}`
            }
          />
          <Step
            done={request.status === 'RESOLVED'}
            icon={CircleCheck}
            label={request.status === 'RESOLVED' ? meta.label : 'Sin cerrar'}
            value={
              request.resolvedAt
                ? `${dayLabel(request.resolvedAt, api.now)}, ${clock(request.resolvedAt)}${request.summary ? ` · ${request.summary}` : ''}`
                : request.status === 'ACTIVE'
                  ? `En curso · ${duration(length ?? 0)}`
                  : 'Pendiente'
            }
          />
        </Block>
        <TaskBlock request={request} />
        {request.evidence.length > 0 && <EvidenceBlock evidence={request.evidence} />}
        {request.aiConversation.length > 0 && <AiConversation request={request} />}
      </Card>

      {history.length > 0 && (
        <Card style={styles.section}>
          <Block
            title={`Otras solicitudes de ${student?.name ?? 'este estudiante'} (${history.length})`}
          >
            {history.slice(0, 6).map((item) => {
              const itemMeta = requestStatusMeta(item);
              return (
                <Row3D
                  key={item.id}
                  onPress={() => navigate('attention', { requestId: item.id })}
                  right={<Tag label={itemMeta.label} tone={itemMeta.color} />}
                  subtitle={`${item.subject} · ${dayLabel(item.createdAt, api.now)}`}
                  title={item.topic}
                />
              );
            })}
          </Block>
        </Card>
      )}
    </ScrollView>
  );
}

/** Detalle de una asesoría acordada (solo lectura). */
export function AdminAppointmentDetail({
  appointmentId,
  backLabel,
  navigate,
  onBack,
}: AdminScreenProps & { appointmentId: string }) {
  const api = useAdminPortal();
  const appointment = api.appointments.find((item) => item.id === appointmentId);
  const back = <BackBar label={backLabel ?? 'Volver a Programadas'} onBack={onBack} />;
  if (!appointment) return <NotFound back={back} message="La asesoría no existe." />;
  const student = byId(api.students, appointment.studentId);
  const teacher = byId(api.teachers, appointment.teacherId);
  const meta = appointmentMeta[appointment.status];
  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      {back}
      <Card style={styles.header}>
        <DetailBanner
          clay={{ kind: 'calendar', palette: BRAND }}
          height={96}
          pill={{ color: status[meta.color].ink, label: meta.label }}
          uid={`ada-${appointment.id}`}
        />
        <View style={styles.headText}>
          <Text style={styles.title}>{appointment.topic}</Text>
          <View style={styles.chips}>
            <Text style={styles.strong}>{student?.name ?? 'Estudiante'}</Text>
            <Tag label={appointment.subject} />
            <Tag
              icon={CalendarClock}
              label={`${dayLabel(appointment.startsAt, api.now)}, ${clock(appointment.startsAt)} · ${appointment.durationMin} min`}
            />
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact
            label="Docente"
            palette={categories.red}
            value={teacher?.name ?? 'Sin docente'}
          />
          <SceneFact label="Modalidad" palette={BRAND} value="Google Meet (demo)" />
          <SceneFact label="Estado" palette={status[meta.color]} value={meta.label} />
        </View>
        {appointment.note ? <Quote>{appointment.note}</Quote> : null}
        <ActionRow>
          {student && (
            <ActionButton
              icon={UserRound}
              label="Expediente del estudiante"
              onPress={() => navigate('students', { studentId: student.id })}
            />
          )}
          {teacher && (
            <ActionButton
              icon={GraduationCap}
              label="Expediente del docente"
              onPress={() => navigate('teachers', { teacherId: teacher.id })}
              variant="primary"
            />
          )}
        </ActionRow>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1 },
  flex: { flex: 1 },
  header: { gap: 12, padding: 12 },
  section: { gap: spacing.md, padding: spacing.md },
  headText: { gap: 6, paddingHorizontal: 6 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  strong: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  facts: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: 2 },
  step: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  stepIcon: {
    alignItems: 'center',
    borderRadius: 12,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  stepLabel: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
});
