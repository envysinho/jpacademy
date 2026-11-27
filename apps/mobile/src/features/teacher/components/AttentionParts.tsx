import { FileText, Image as ImageIcon, Sparkles, UserRound, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GoogleMeetIcon } from '@/components/brand/GoogleMeetIcon';
import { brand, categories, colors, fontFamily, radius, shadows, spacing } from '@/theme';

import type { AttentionOutcome, ChatLine, Evidence, HelpRequest } from '../ui/portalContract';
import { clock } from '../ui/time';

import { ActionButton } from './ActionButton';
import { Tag } from './Chips';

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

/** Tarea asociada a la solicitud: título, enunciado e intentos. */
export function TaskBlock({ request }: { request: HelpRequest }) {
  return (
    <Block
      right={
        request.task.attempts && (
          <Tag
            label={`Intentos ${request.task.attempts.used} de ${request.task.attempts.max}`}
            tone={
              request.task.attempts.used >= request.task.attempts.max ? 'intervention' : undefined
            }
          />
        )
      }
      title="Tarea"
    >
      <View style={styles.taskCard}>
        <Text style={styles.taskTitle}>{request.task.title}</Text>
        <Text style={styles.body}>{request.task.statement}</Text>
        <Text style={styles.muted}>
          {request.subject} · {request.topic}
        </Text>
      </View>
    </Block>
  );
}

/** Evidencias ficticias: miniaturas sin archivo real (no hay almacenamiento en esta fase). */
export function EvidenceBlock({ evidence }: { evidence: Evidence[] }) {
  return (
    <Block right={<Tag label="Ficticias" />} title="Evidencias">
      {evidence.length ? (
        <View style={styles.evidence}>
          {evidence.map((item) => {
            const Icon = item.kind === 'PHOTO' ? ImageIcon : FileText;
            const palette = item.kind === 'PHOTO' ? categories.orange : categories.red;
            return (
              <View
                key={item.id}
                accessibilityLabel={`Evidencia ficticia: ${item.name}`}
                style={styles.evidenceItem}
              >
                <View style={[styles.evidenceThumb, { backgroundColor: palette.soft }]}>
                  <Icon color={palette.ink} size={22} strokeWidth={2} />
                </View>
                <Text numberOfLines={1} style={styles.evidenceName}>
                  {item.name}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={styles.muted}>Sin evidencias adjuntas.</Text>
      )}
    </Block>
  );
}

/** Burbuja de chat (mismo lenguaje que el chat del alumno, vista del docente). */
export function ChatBubble({ line }: { line: ChatLine }) {
  if (line.from === 'system') {
    return (
      <View style={styles.systemRow}>
        <Text style={styles.systemText}>
          {line.text} · {clock(line.at)}
        </Text>
      </View>
    );
  }
  const isTeacher = line.from === 'teacher';
  const isAi = line.from === 'ai';
  return (
    <View style={[styles.messageRow, isTeacher && styles.messageRowRight]}>
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: isAi
              ? brand.blueSoft
              : isTeacher
                ? categories.green.soft
                : colors.track,
          },
        ]}
      >
        {isAi ? (
          <Sparkles color={brand.blueDeep} size={14} strokeWidth={2.2} />
        ) : (
          <UserRound
            color={isTeacher ? categories.green.ink : colors.text}
            size={14}
            strokeWidth={2.2}
          />
        )}
      </View>
      <View style={[styles.messageColumn, isTeacher && styles.messageColumnRight]}>
        <View style={[styles.bubble, isTeacher ? styles.bubbleTeacher : styles.bubbleOther]}>
          <Text style={styles.body}>{line.text}</Text>
        </View>
        <Text style={styles.meta}>
          {isAi ? 'Asistente IA' : isTeacher ? 'Tú' : 'Estudiante'} · {clock(line.at)}
        </Text>
      </View>
    </View>
  );
}

function ModalFrame({
  children,
  onClose,
  title,
}: {
  children: ReactNode;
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
    <ModalFrame onClose={onClose} title="Asesoría por Meet (simulación)">
      <View style={styles.meetRow}>
        <View style={styles.meetIcon}>
          <GoogleMeetIcon size={30} />
        </View>
        <Text style={[styles.body, styles.flex]}>
          En esta demo no se crea ningún enlace ni se contacta con Google Meet. La asesoría por
          videollamada y su programación se definirán en diciembre.
        </Text>
      </View>
      <ActionButton label="Entendido" onPress={onClose} variant="primary" />
    </ModalFrame>
  );
}

const OUTCOMES: { key: AttentionOutcome; label: string; hint: string }[] = [
  { hint: 'La duda quedó aclarada.', key: 'RESOLVED', label: 'Resuelta' },
  {
    hint: 'Conviene una asesoría o revisión posterior.',
    key: 'FOLLOW_UP',
    label: 'Requiere seguimiento',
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
    <ModalFrame onClose={onClose} title={`Finalizar atención · ${studentName}`}>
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
              style={[styles.outcome, isActive && styles.outcomeActive]}
            >
              <View style={[styles.radio, isActive && styles.radioActive]}>
                {isActive && <View style={styles.radioDot} />}
              </View>
              <View style={styles.flex}>
                <Text style={styles.outcomeLabel}>{item.label}</Text>
                <Text style={styles.muted}>{item.hint}</Text>
              </View>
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
  block: { gap: spacing.sm },
  blockHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  taskCard: { backgroundColor: colors.background, borderRadius: radius.chip, gap: 6, padding: 12 },
  taskTitle: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  meta: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11 },
  evidence: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  evidenceItem: { gap: 4, width: 104 },
  evidenceThumb: {
    alignItems: 'center',
    borderRadius: radius.chip,
    height: 72,
    justifyContent: 'center',
    width: 104,
  },
  evidenceName: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 11 },
  systemRow: { alignItems: 'center', paddingVertical: 2 },
  systemText: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 11,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  messageRow: { alignItems: 'flex-end', flexDirection: 'row', gap: spacing.sm },
  messageRowRight: { flexDirection: 'row-reverse' },
  avatar: {
    alignItems: 'center',
    borderRadius: radius.pill,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  messageColumn: { flexShrink: 1, gap: 2, maxWidth: '80%' },
  messageColumnRight: { alignItems: 'flex-end' },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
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
    maxWidth: 520,
    padding: spacing.lg,
    width: '100%',
  },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  sheetTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 18 },
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  sheetActions: { flexDirection: 'row', gap: spacing.sm },
  meetRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  meetIcon: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.chip,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  outcomes: { gap: spacing.sm },
  outcome: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.chip,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 12,
  },
  outcomeActive: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  outcomeLabel: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
  radio: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  radioActive: { borderColor: brand.blue },
  radioDot: { backgroundColor: brand.blue, borderRadius: radius.pill, height: 10, width: 10 },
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
