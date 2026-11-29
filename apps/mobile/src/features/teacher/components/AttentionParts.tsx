import {
  CircleCheck,
  Clock3,
  FileText,
  Image as ImageIcon,
  Repeat,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { Clay3DIcon, type Clay3DKind } from '@/components/Clay3DIcon';
import { Raised3D } from '@/components/Raised3D';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { brand, categories, colors, fontFamily, radius, shadows, spacing } from '@/theme';

import type {
  AttentionOutcome,
  ChatLine,
  Classroom,
  Evidence,
  HelpRequest,
  StudentRecord,
} from '../ui/portalContract';
import { seatLabel } from '../ui/selectors';
import { clock, duration } from '../ui/time';

import { ActionButton } from './ActionButton';
import { ModalityTag, Tag } from './Chips';
import { subjectVisual } from './subjectVisuals';

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

export function Block({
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

/** Miniatura de la materia (portada 3D original, como en las filas de Tareas). */
export function SubjectThumb({
  id,
  size = 56,
  subject,
}: {
  id: string;
  size?: number;
  subject: string;
}) {
  const visual = subjectVisual(subject);
  return (
    <CourseBanner
      compact
      color={visual.color}
      icon={visual.icon}
      style={{ height: size, width: size }}
      uid={`at-${id}`}
    />
  );
}

/** Tiempo de espera: naranja a partir de 15 min. */
export function WaitChip({ minutes }: { minutes: number }) {
  const long = minutes >= 15;
  return (
    <View
      accessibilityLabel={`Espera ${duration(minutes)}`}
      style={[styles.waitChip, { backgroundColor: long ? categories.orange.soft : colors.track }]}
    >
      <Clock3 color={long ? categories.orange.ink : colors.text} size={13} strokeWidth={2.4} />
      <Text numberOfLines={1} style={[styles.waitText, long && { color: categories.orange.ink }]}>
        {duration(minutes)}
      </Text>
    </View>
  );
}

/** Cabecera del caso: título, nombre, aula/asiento y modalidad. */
export function CaseHead({
  classrooms,
  right,
  student,
  title,
}: {
  classrooms: Classroom[];
  right?: ReactNode;
  student?: StudentRecord;
  title: string;
}) {
  return (
    <View style={styles.caseHead}>
      <Text style={styles.caseTitle}>{title}</Text>
      {student && (
        <View style={styles.caseMeta}>
          <Text style={styles.caseStudent}>{student.name}</Text>
          <Text style={styles.meta}>· {seatLabel(student, classrooms)}</Text>
          <ModalityTag value={student.modality} />
          {right}
        </View>
      )}
    </View>
  );
}

/** Conversación previa con la IA (solo lectura). */
export function AiConversation({ request }: { request: HelpRequest }) {
  return (
    <Block right={<Tag label="Solo lectura" />} title="Conversación previa con la IA">
      {request.aiConversation.length ? (
        <View style={styles.chatList}>
          {request.aiConversation.map((line) => (
            <ChatBubble key={line.id} line={line} />
          ))}
        </View>
      ) : (
        <Text style={styles.bodyMuted}>Sin conversación previa registrada.</Text>
      )}
    </Block>
  );
}

/** Cita del motivo (texto del alumno o del asistente). */
export function Quote({ children }: { children: string }) {
  return (
    <View style={styles.quote}>
      <Text style={styles.quoteText}>«{children}»</Text>
    </View>
  );
}

/** Tarea asociada a la solicitud: título, enunciado e intentos (como «Instrucciones»). */
export function TaskBlock({ request }: { request: HelpRequest }) {
  const attempts = request.task.attempts;
  return (
    <Block
      right={
        attempts && (
          <Tag
            label={`Intentos ${attempts.used} de ${attempts.max}`}
            tone={attempts.used >= attempts.max ? 'intervention' : undefined}
          />
        )
      }
      title="Tarea"
    >
      <Text style={styles.taskTitle}>{request.task.title}</Text>
      <Text style={styles.bodyMuted}>{request.task.statement}</Text>
    </Block>
  );
}

/** Evidencias ficticias como el «Material» de Tareas (botones 3D blancos, sin archivo real). */
export function EvidenceBlock({ evidence }: { evidence: Evidence[] }) {
  return (
    <Block right={<Tag label="Ficticias" />} title="Evidencias">
      {evidence.length ? (
        <View style={styles.evidence}>
          {evidence.map((item) => {
            const Icon = item.kind === 'PHOTO' ? ImageIcon : FileText;
            const palette = item.kind === 'PHOTO' ? categories.orange : categories.red;
            return (
              <Raised3D
                key={item.id}
                depth={3}
                faceStyle={styles.evidenceItem}
                radius={radius.chip}
                variant="white"
              >
                <View
                  accessibilityLabel={`Evidencia ficticia: ${item.name}`}
                  style={[styles.evidenceIcon, { backgroundColor: palette.soft }]}
                >
                  <Icon color={palette.ink} size={16} strokeWidth={2.2} />
                </View>
                <Text numberOfLines={1} style={styles.evidenceName}>
                  {item.name}
                </Text>
              </Raised3D>
            );
          })}
        </View>
      ) : (
        <Text style={styles.bodyMuted}>Sin evidencias adjuntas.</Text>
      )}
    </Block>
  );
}

function Avatar({ from }: { from: ChatLine['from'] }) {
  if (from === 'ai') {
    return (
      <Raised3D depth={2} faceStyle={styles.avatar} variant="primary">
        <Sparkles color={brand.onBlue} size={15} strokeWidth={2.2} />
      </Raised3D>
    );
  }
  const isTeacher = from === 'teacher';
  return (
    <View
      style={[
        styles.avatar,
        styles.avatarFlat,
        { backgroundColor: isTeacher ? categories.green.soft : colors.track },
      ]}
    >
      <UserRound
        color={isTeacher ? categories.green.ink : colors.text}
        size={15}
        strokeWidth={2.2}
      />
    </View>
  );
}

/** Burbuja de chat con el mismo lenguaje que el chat del alumno (vista del docente). */
export function ChatBubble({ line }: { line: ChatLine }) {
  if (line.from === 'system') {
    return (
      <View style={styles.systemRow}>
        <View style={styles.systemPill}>
          <Text style={styles.systemText}>
            {line.text} · {clock(line.at)}
          </Text>
        </View>
      </View>
    );
  }
  const isTeacher = line.from === 'teacher';
  return (
    <View style={[styles.messageRow, isTeacher && styles.messageRowRight]}>
      <Avatar from={line.from} />
      <View style={[styles.messageColumn, isTeacher && styles.messageColumnRight]}>
        <View style={[styles.bubble, isTeacher ? styles.bubbleTeacher : styles.bubbleOther]}>
          <Text style={styles.body}>{line.text}</Text>
        </View>
        <Text style={styles.meta}>
          {line.from === 'ai' ? 'Asistente IA' : isTeacher ? 'Tú' : 'Estudiante'} · {clock(line.at)}
        </Text>
      </View>
    </View>
  );
}

function ModalFrame({
  children,
  clay,
  onClose,
  title,
}: {
  children: ReactNode;
  clay: Clay3DKind;
  onClose: () => void;
  title: string;
}) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible>
      <View style={styles.backdrop}>
        <View pointerEvents="none" style={styles.scrim} />
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetIcon}>
              <SoftScene base={brand.blue} />
              <Clay3DIcon kind={clay} palette={BRAND} size={44} />
            </View>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable
              accessibilityLabel="Cerrar"
              accessibilityRole="button"
              onPress={onClose}
              style={styles.close}
            >
              <X color={colors.text} size={20} strokeWidth={2.4} />
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Asesoría por Meet: solo simulación (no crea enlace ni contacta servicios externos). */
export function MeetDemoModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalFrame clay="headset" onClose={onClose} title="Asesoría por Meet (simulación)">
      <View style={styles.meetRow}>
        <Raised3D depth={3} faceStyle={styles.meetIcon} radius={radius.chip} variant="white">
          <GoogleMeetIcon size={28} />
        </Raised3D>
        <Text style={[styles.body, styles.flex]}>
          En esta demo no se crea ningún enlace ni se contacta con Google Meet. La asesoría por
          videollamada y su programación se definirán en diciembre.
        </Text>
      </View>
      <ActionButton label="Entendido" onPress={onClose} variant="primary" />
    </ModalFrame>
  );
}

type Palette = { base: string; ink: string; soft: string };

const OUTCOMES: {
  hint: string;
  icon: typeof CircleCheck;
  key: AttentionOutcome;
  label: string;
  palette: Palette;
}[] = [
  {
    hint: 'La duda quedó aclarada.',
    icon: CircleCheck,
    key: 'RESOLVED',
    label: 'Resuelta',
    palette: categories.green,
  },
  {
    hint: 'Conviene una asesoría o revisión posterior.',
    icon: Repeat,
    key: 'FOLLOW_UP',
    label: 'Requiere seguimiento',
    palette: BRAND,
  },
];

/** Finalizar la atención activa con resultado y resumen opcional (se guarda en el historial). */
export function FinishAttentionModal({
  onClose,
  onConfirm,
  studentName,
}: {
  onClose: () => void;
  onConfirm: (input: { outcome: AttentionOutcome; summary?: string }) => Promise<boolean>;
  studentName: string;
}) {
  const [outcome, setOutcome] = useState<AttentionOutcome>('RESOLVED');
  const [summary, setSummary] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <ModalFrame clay="badge" onClose={onClose} title={`Finalizar atención · ${studentName}`}>
      <Text style={styles.label}>Resultado</Text>
      <View style={styles.outcomes}>
        {OUTCOMES.map((item) => {
          const isActive = item.key === outcome;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: isActive }}
              onPress={() => setOutcome(item.key)}
              style={styles.flex}
            >
              {({ pressed }) => (
                <Raised3D
                  depth={4}
                  faceStyle={[styles.outcome, isActive && { borderColor: item.palette.base }]}
                  palette={item.palette}
                  pressed={pressed}
                  radius={radius.card}
                  variant={isActive ? 'soft' : 'white'}
                >
                  <item.icon color={item.palette.ink} size={22} strokeWidth={2.4} />
                  <Text style={[styles.outcomeLabel, isActive && { color: item.palette.ink }]}>
                    {item.label}
                  </Text>
                  <Text style={styles.meta}>{item.hint}</Text>
                </Raised3D>
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>Resumen (opcional)</Text>
      <TextInput
        accessibilityLabel="Resumen de la atención"
        multiline
        onChangeText={setSummary}
        placeholder="Qué se trabajó y próximos pasos…"
        placeholderTextColor={colors.textMuted}
        style={styles.textarea}
        value={summary}
      />
      {failed && (
        <Text style={styles.error}>No se pudo finalizar la atención. Inténtalo de nuevo.</Text>
      )}
      <View style={styles.sheetActions}>
        <ActionButton label="Cancelar" onPress={onClose} style={styles.flex} />
        <ActionButton
          disabled={busy}
          label="Finalizar y liberar cupo"
          onPress={async () => {
            setBusy(true);
            const ok = await onConfirm({ outcome, summary: summary.trim() || undefined });
            setBusy(false);
            if (ok) onClose();
            else setFailed(true);
          }}
          style={styles.flex}
          variant="primary"
        />
      </View>
    </ModalFrame>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  waitChip: {
    alignItems: 'center',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  waitText: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  caseHead: { gap: 6 },
  caseTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 22, letterSpacing: -0.4 },
  caseMeta: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  caseStudent: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  chatList: { gap: 12, paddingVertical: spacing.xs },
  block: { gap: 8, paddingHorizontal: 6 },
  blockHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  taskTitle: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  bodyMuted: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  meta: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11 },
  quote: {
    backgroundColor: brand.blueSoft,
    borderLeftColor: brand.blue,
    borderLeftWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  quoteText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20 },
  evidence: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  evidenceItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    height: 44,
    paddingHorizontal: 10,
  },
  evidenceIcon: {
    alignItems: 'center',
    borderRadius: 8,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  evidenceName: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13, maxWidth: 180 },
  systemRow: { alignItems: 'center', paddingVertical: 2 },
  systemPill: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  systemText: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  messageRow: { alignItems: 'flex-end', flexDirection: 'row', gap: spacing.sm },
  messageRowRight: { flexDirection: 'row-reverse' },
  avatar: {
    alignItems: 'center',
    borderRadius: radius.pill,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  avatarFlat: {},
  messageColumn: { flexShrink: 1, gap: 3, maxWidth: '80%' },
  messageColumnRight: { alignItems: 'flex-end' },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleTeacher: { backgroundColor: brand.blueSoft, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.surface, borderBottomLeftRadius: 4, ...shadows.card },
  backdrop: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: spacing.lg },
  scrim: {
    backgroundColor: brand.blueNight,
    bottom: 0,
    left: 0,
    opacity: 0.4,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    gap: spacing.md,
    maxWidth: 560,
    padding: spacing.lg,
    width: '100%',
  },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  sheetIcon: {
    alignItems: 'center',
    backgroundColor: brand.blueSoft,
    borderRadius: radius.chip,
    height: 56,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 56,
  },
  sheetTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 18 },
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  sheetActions: { flexDirection: 'row', gap: spacing.sm },
  meetRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  meetIcon: { alignItems: 'center', height: 56, justifyContent: 'center', width: 56 },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  outcomes: { flexDirection: 'row', gap: spacing.sm },
  outcome: {
    borderColor: 'transparent',
    borderWidth: 2,
    gap: 4,
    minHeight: 104,
    padding: 14,
  },
  outcomeLabel: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  textarea: {
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    minHeight: 88,
    padding: 12,
    textAlignVertical: 'top',
  },
  error: { color: colors.danger, fontFamily: fontFamily.medium, fontSize: 13 },
});
