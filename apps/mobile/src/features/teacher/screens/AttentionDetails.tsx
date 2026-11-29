import { CalendarClock, Clock3, Headset, UserRound, Video } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { SoftScene } from '@/components/SoftScene';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton, ActionRow } from '../components/ActionButton';
import {
  AiConversation,
  Block,
  CaseHead,
  ChatBubble,
  EvidenceBlock,
  Quote,
  TaskBlock,
} from '../components/AttentionParts';
import { BackBar } from '../components/BackBar';
import { Tag } from '../components/Chips';
import { DetailBanner } from '../components/DetailBanner';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { SceneFact } from '../components/SceneFact';
import {
  appointmentMeta,
  queueLabelMeta,
  reasonMeta,
  requestStatusMeta,
} from '../components/statusVisuals';
import { subjectVisual } from '../components/subjectVisuals';
import type { TeacherNavigate } from '../ui/navigation';
import type { Appointment, HelpRequest } from '../ui/portalContract';
import { attentionMinutes, studentById, waitingMinutes } from '../ui/selectors';
import { useTeacherPortal } from '../ui/TeacherPortalData';
import { clock, dayLabel, duration, relativeTime, shortDate } from '../ui/time';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

type BackProps = { backLabel?: string; onBack?: () => void };

/** Página de detalle: «Volver» y una única superficie de scroll. */
function DetailPage({ back, children }: { back: BackProps; children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.page} style={styles.fill}>
      <BackBar label={back.backLabel ?? 'Volver a Atenciones'} onBack={back.onBack} />
      {children}
    </ScrollView>
  );
}

function Missing({ back, message }: { back: BackProps; message: string }) {
  return (
    <DetailPage back={back}>
      <Card>
        <PanelState message={message} title="No disponible" visual="clipboard" />
      </Card>
    </DetailPage>
  );
}

/** Detalle de una solicitud de la cola: contexto completo, Ver expediente y Tomar atención. */
export function RequestDetail({
  back,
  navigate,
  requestId,
}: {
  back: BackProps;
  navigate: TeacherNavigate;
  requestId: string;
}) {
  const api = useTeacherPortal();
  const [taking, setTaking] = useState(false);
  const [takeError, setTakeError] = useState<string>();
  const request = api.requests.find((item) => item.id === requestId);
  if (!request) return <Missing back={back} message="La solicitud ya no existe." />;
  const student = studentById(api.students, request.studentId);
  const active = api.activeRequest;
  const activeStudent = studentById(api.students, active?.studentId);
  const reason = reasonMeta[request.reasonKind];
  const isPending = request.status === 'PENDING';
  const queueLabel = queueLabelMeta[request.reasonKind];

  const take = async () => {
    setTaking(true);
    const result = await api.takeRequest(request.id);
    setTaking(false);
    if (result.ok) {
      // Sustituye el detalle: al volver de la atención se regresa a la cola.
      navigate('attention', { attentionsView: 'active' }, { replace: true });
    } else {
      setTakeError(
        result.reason === 'ACTIVE_EXISTS'
          ? 'Ya tienes una atención activa. Finalízala para tomar otra.'
          : 'No se pudo tomar la solicitud. Puede que ya no esté pendiente.',
      );
    }
  };

  return (
    <DetailPage back={back}>
      <Card style={styles.header}>
        <DetailBanner
          course={subjectVisual(request.subject)}
          height={104}
          pill={{ color: brand.blueDeep, label: request.subject }}
          uid={`request-${request.id}`}
        />
        <CaseHead classrooms={api.classrooms} student={student} title={request.topic} />
        <View style={styles.chips}>
          {isPending ? (
            <Tag icon={queueLabel.icon} label={queueLabel.label} tone={queueLabel.color} />
          ) : (
            <>
              <Tag icon={reason.icon} label={reason.label} tone={reason.color} />
              <Tag
                label={requestStatusMeta(request).label}
                tone={requestStatusMeta(request).color}
              />
            </>
          )}
          <Tag icon={Clock3} label={`Espera ${duration(waitingMinutes(request, api.now))}`} />
          <Tag label={`Recibida ${relativeTime(request.createdAt, api.now).toLowerCase()}`} />
        </View>
        {isPending && active ? (
          <Notice icon={Headset} tone="waiting">
            Ya atiendes a {activeStudent?.name ?? 'otro estudiante'}. Solo puedes tener una atención
            activa: finalízala para tomar esta. Consultar este caso no lo asigna.
          </Notice>
        ) : (
          takeError && <Notice tone="waiting">{takeError}</Notice>
        )}
        {!isPending && (
          <Notice>
            {request.status === 'ACTIVE'
              ? 'Esta solicitud ya está en atención.'
              : 'Esta solicitud ya se cerró; su registro está en el historial.'}
          </Notice>
        )}
        <ActionRow>
          {student && (
            <ActionButton
              accessibilityHint="Abre el perfil sin tomar ni cerrar la solicitud"
              icon={UserRound}
              label="Ver expediente"
              onPress={() => navigate('students', { studentId: student.id })}
            />
          )}
          {active ? (
            <ActionButton
              icon={Headset}
              label="Volver a atención activa"
              onPress={() => navigate('attention', { attentionsView: 'active' })}
              variant="primary"
            />
          ) : (
            <ActionButton
              accessibilityHint="Pasa a ser tu atención activa"
              disabled={!isPending || taking}
              icon={Headset}
              label={taking ? 'Tomando…' : 'Tomar atención'}
              onPress={() => void take()}
              variant="primary"
            />
          )}
        </ActionRow>
      </Card>

      <Card style={styles.section}>
        <Block title="Motivo">
          <Quote>{request.reasonText}</Quote>
        </Block>
        <TaskBlock request={request} />
        <EvidenceBlock evidence={request.evidence} />
      </Card>

      <Card style={styles.section}>
        <AiConversation request={request} />
      </Card>
    </DetailPage>
  );
}

const APPOINTMENT_VISUAL = {
  CANCELLED: { kind: 'calendar' as const, palette: status.idle },
  DONE: { kind: 'badge' as const, palette: categories.green },
  SCHEDULED: { kind: 'calendar' as const, palette: BRAND },
};

/** Detalle de una asesoría programada (Meet representado como demo, sin enlaces). */
export function AppointmentDetail({
  appointmentId,
  back,
  navigate,
}: {
  appointmentId: string;
  back: BackProps;
  navigate: TeacherNavigate;
}) {
  const api = useTeacherPortal();
  const item: Appointment | undefined = api.appointments.find((a) => a.id === appointmentId);
  if (!item) return <Missing back={back} message="La asesoría ya no existe." />;
  const student = studentById(api.students, item.studentId);
  const meta = appointmentMeta[item.status];
  const visual = APPOINTMENT_VISUAL[item.status];

  return (
    <DetailPage back={back}>
      <Card style={styles.header}>
        <DetailBanner
          clay={{ kind: visual.kind, palette: visual.palette }}
          height={104}
          pill={{ color: status[meta.color].ink, label: meta.label }}
          uid={`appointment-${item.id}`}
        />
        <CaseHead classrooms={api.classrooms} student={student} title={item.topic} />
        <View style={styles.facts}>
          <SceneFact
            label={dayLabel(item.startsAt, api.now)}
            palette={BRAND}
            value={`${clock(item.startsAt)} · ${shortDate(item.startsAt)}`}
          />
          <SceneFact
            label="Duración"
            palette={categories.green}
            value={`${item.durationMin} min`}
          />
          <SceneFact label="Materia" palette={categories.orange} value={item.subject} />
        </View>
        <ActionRow>
          {student && (
            <ActionButton
              icon={UserRound}
              label="Ver expediente"
              onPress={() =>
                navigate('students', { profileTab: 'attention', studentId: student.id })
              }
            />
          )}
          <ActionButton
            accessibilityHint="No disponible en la demo: no se generan enlaces reales"
            disabled
            icon={Video}
            label="Unirse por Meet (demo)"
            onPress={() => undefined}
          />
        </ActionRow>
      </Card>

      <Card style={styles.section}>
        <Block title="Modalidad de reunión">
          <View style={styles.meet}>
            <View style={styles.meetIcon}>
              <GoogleMeetIcon size={26} />
            </View>
            <Text style={[styles.body, styles.fill]}>
              Google Meet · asesoría simulada. La demo no crea ni abre enlaces de reunión.
            </Text>
          </View>
        </Block>
        {item.note && (
          <Block title="Nota">
            <Text style={styles.bodyMuted}>{item.note}</Text>
          </Block>
        )}
        <Notice icon={CalendarClock}>
          Prototipo de consulta: la disponibilidad, la confirmación, la cancelación y los enlaces
          reales se definirán en diciembre. Las solicitudes inmediatas siguen en la cola.
        </Notice>
      </Card>
    </DetailPage>
  );
}

/** Detalle de solo lectura de un caso cerrado por el docente. */
export function HistoryDetail({
  back,
  navigate,
  requestId,
}: {
  back: BackProps;
  navigate: TeacherNavigate;
  requestId: string;
}) {
  const api = useTeacherPortal();
  const request: HelpRequest | undefined = api.requests.find((item) => item.id === requestId);
  if (!request) return <Missing back={back} message="El caso ya no existe." />;
  const student = studentById(api.students, request.studentId);
  const transcript = api.messages[request.id] ?? [];
  const outcome = requestStatusMeta(request);
  const outcomePalette = outcome.color === 'learning' ? categories.green : BRAND;
  const minutes = attentionMinutes(request, api.now);

  return (
    <DetailPage back={back}>
      <Card style={styles.header}>
        <DetailBanner
          course={subjectVisual(request.subject)}
          height={88}
          pill={{ color: brand.blueDeep, label: request.subject }}
          uid={`history-${request.id}`}
        />
        <CaseHead classrooms={api.classrooms} student={student} title={request.topic} />
        <View style={[styles.result, { backgroundColor: outcomePalette.soft }]}>
          <SoftScene base={outcomePalette.base} />
          <Clay3DIcon kind="badge" palette={outcomePalette} size={56} />
          <View style={styles.resultText}>
            <Text style={[styles.resultTitle, { color: outcomePalette.ink }]}>{outcome.label}</Text>
            <Text style={styles.body}>{request.summary ?? 'Sin resumen registrado.'}</Text>
          </View>
        </View>
        <View style={styles.facts}>
          <SceneFact
            label="Fecha"
            palette={BRAND}
            value={
              request.resolvedAt
                ? `${dayLabel(request.resolvedAt, api.now)} · ${clock(request.resolvedAt)}`
                : 'Sin datos'
            }
          />
          <SceneFact
            label="Espera"
            palette={categories.orange}
            value={duration(waitingMinutes(request, api.now))}
          />
          <SceneFact
            label="Duración"
            palette={status.attention}
            value={minutes === undefined ? 'Sin datos' : duration(minutes)}
          />
        </View>
        {student && (
          <ActionRow>
            <ActionButton
              icon={UserRound}
              label="Ver expediente"
              onPress={() =>
                navigate('students', { profileTab: 'attention', studentId: student.id })
              }
            />
          </ActionRow>
        )}
      </Card>

      <Card style={styles.section}>
        <Block title="Motivo de la solicitud">
          <Quote>{request.reasonText}</Quote>
        </Block>
        <TaskBlock request={request} />
        <EvidenceBlock evidence={request.evidence} />
      </Card>

      <Card style={styles.section}>
        <Block title="Conversación con el docente">
          {transcript.length ? (
            <View style={styles.chatList}>
              {transcript.map((line) => (
                <ChatBubble key={line.id} line={line} />
              ))}
            </View>
          ) : (
            <Text style={styles.bodyMuted}>Sin mensajes registrados en esta sesión demo.</Text>
          )}
        </Block>
        <AiConversation request={request} />
        <Notice>
          Solo lectura: es tu historial personal de atenciones; un caso cerrado no se reabre
          automáticamente.
        </Notice>
      </Card>
    </DetailPage>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { gap: spacing.md, padding: spacing.lg },
  header: { gap: spacing.md, padding: 12 },
  section: { gap: spacing.md, padding: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  facts: { flexDirection: 'row', gap: spacing.sm },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  bodyMuted: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  chatList: { gap: 12 },
  meet: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  meetIcon: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  result: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    overflow: 'hidden',
    padding: 14,
  },
  resultText: { flex: 1, gap: 4 },
  resultTitle: { fontFamily: fontFamily.bold, fontSize: 15 },
});
