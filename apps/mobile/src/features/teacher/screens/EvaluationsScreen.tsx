import {
  CalendarClock,
  FileText,
  Pencil,
  Repeat,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/Card';
import { Clay3DIcon } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { ProgressRing } from '@/components/ProgressRing';
import { Raised3D } from '@/components/Raised3D';
import { SceneStatTile } from '@/components/SceneStatTile';
import { SoftScene } from '@/components/SoftScene';
import { CourseBanner } from '@/features/dashboard/components/courses/CourseBanner';
import { PROVISIONAL_PASSING_GRADE } from '@/features/dashboard/data/studentSelectors';
import { brand, categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { ActionButton, ActionRow } from '../components/ActionButton';
import { Block } from '../components/AttentionParts';
import { BackBar } from '../components/BackBar';
import { Tag } from '../components/Chips';
import { DetailBanner } from '../components/DetailBanner';
import { Notice } from '../components/Notice';
import { PanelState } from '../components/PanelState';
import { SceneFact } from '../components/SceneFact';
import { evaluationStatusMeta, modalityMeta } from '../components/statusVisuals';
import { StudentRow } from '../components/StudentRow';
import { subjectVisual } from '../components/subjectVisuals';
import { useTeacherPortalSession } from '../data/TeacherPortalSession';
import type { SectionParams, TeacherNavigate } from '../ui/navigation';
import type { Evaluation } from '../ui/portalContract';
import { formatGrade, studentById } from '../ui/selectors';
import { DEMO_TEACHER_ID, useTeacherPortal } from '../ui/TeacherPortalData';
import { relativeTime, shortDate, timeOf } from '../ui/time';

type Filter = 'ALL' | Evaluation['status'];

const BRAND = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };
const NARROW_WIDTH = 760;
const STAGGER = 70;

const subjectOf = (evaluation: Evaluation) => evaluation.topic.split(' · ')[0];

function GradeRing({ size = 48, value }: { size?: number; value?: number }) {
  const passed = value !== undefined && value >= PROVISIONAL_PASSING_GRADE;
  return (
    <ProgressRing
      color={passed ? categories.green.base : categories.red.base}
      size={size}
      strokeWidth={size > 50 ? 7 : 5}
      trackColor={colors.track}
      value={((value ?? 0) / 20) * 100}
    >
      <Text style={[styles.ringValue, size > 50 && styles.ringValueLarge]}>
        {value === undefined ? '—' : formatGrade(value)}
      </Text>
    </ProgressRing>
  );
}

/** Corrección demo: nota 0–20 y motivo; conserva la nota original y el historial. */
function CorrectionModal({
  evaluation,
  isSchool,
  onClose,
}: {
  evaluation: Evaluation;
  isSchool: boolean;
  onClose: () => void;
}) {
  const { correctEvaluation } = useTeacherPortalSession();
  const [grade, setGrade] = useState(() => {
    const initial = evaluation.effectiveGrade ?? evaluation.aiGrade;
    return initial === undefined ? '' : formatGrade(initial);
  });
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const value = Number(grade.replace(',', '.'));
  const valid = grade.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 20;

  const save = async () => {
    if (!valid) return setError('La nota debe estar entre 0 y 20.');
    if (!reason.trim()) return setError('Escribe el motivo de la corrección.');
    setBusy(true);
    try {
      await correctEvaluation(evaluation.id, { grade: value, reason, teacherId: DEMO_TEACHER_ID });
      onClose();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la corrección.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible>
      <View style={styles.backdrop}>
        <View pointerEvents="none" style={styles.scrim} />
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetIcon}>
              <SoftScene base={brand.blue} />
              <Clay3DIcon kind="clipboard" palette={BRAND} size={44} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.sheetTitle}>Corregir calificación</Text>
              <Text numberOfLines={1} style={styles.muted}>
                {evaluation.title}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Cerrar"
              accessibilityRole="button"
              onPress={onClose}
              style={styles.close}
            >
              <X color={colors.text} size={20} strokeWidth={2.4} />
            </Pressable>
          </View>
          <View style={styles.facts}>
            <SceneFact
              label="Nota original IA"
              palette={status.ai}
              value={
                evaluation.aiGrade === undefined ? '—' : `${formatGrade(evaluation.aiGrade)}/20`
              }
            />
            <SceneFact
              label="Nota vigente"
              palette={
                evaluation.effectiveGrade !== undefined &&
                evaluation.effectiveGrade >= PROVISIONAL_PASSING_GRADE
                  ? categories.green
                  : categories.red
              }
              value={
                evaluation.effectiveGrade === undefined
                  ? '—'
                  : `${formatGrade(evaluation.effectiveGrade)}/20`
              }
            />
          </View>
          <Text style={styles.label}>Nueva nota (0–20)</Text>
          <TextInput
            accessibilityLabel="Nueva calificación entre 0 y 20"
            keyboardType="decimal-pad"
            maxLength={5}
            onChangeText={(text) => {
              setGrade(text);
              setError(undefined);
            }}
            placeholder="Ej. 15"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, !valid && grade.trim() !== '' && styles.inputError]}
            value={grade}
          />
          <Text style={styles.label}>Motivo</Text>
          <TextInput
            accessibilityLabel="Motivo de la corrección"
            multiline
            onChangeText={(text) => {
              setReason(text);
              setError(undefined);
            }}
            placeholder="Por qué se corrige la nota…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.textarea]}
            value={reason}
          />
          <Text style={styles.note}>
            Corrección local de demostración: se guarda con la nota original, autor y fecha; no
            altera el avance curricular ni desbloquea lecciones.
            {isSchool ? ' Es una nota de práctica, no una calificación oficial del colegio.' : ''}
          </Text>
          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <ActionRow>
            <ActionButton label="Cancelar" onPress={onClose} style={styles.flex} />
            <ActionButton
              disabled={busy}
              label="Guardar corrección"
              onPress={save}
              style={styles.flex}
              variant="primary"
            />
          </ActionRow>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Evaluaciones: supervisión de la calificación IA y corrección local (Codex: lógica y
 * contratos; Claude: presentación con el lenguaje 3D del alumno). Las notas no son oficiales.
 */
export function EvaluationsScreen({
  backLabel,
  navigate,
  onBack,
  params = {},
}: {
  backLabel?: string;
  navigate?: TeacherNavigate;
  onBack?: () => void;
  params?: SectionParams;
}) {
  const api = useTeacherPortal();
  const [width, setWidth] = useState(0);
  const isNarrow = width > 0 && width < NARROW_WIDTH;
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selectedId, setSelectedId] = useState(params.requestId);
  const [editing, setEditing] = useState(false);

  const evaluations = useMemo(
    () => [...api.evaluations].sort((a, b) => timeOf(b.submittedAt) - timeOf(a.submittedAt)),
    [api.evaluations],
  );
  const countOf = (value: Filter) =>
    value === 'ALL'
      ? evaluations.length
      : evaluations.filter((item) => item.status === value).length;
  const visible =
    filter === 'ALL' ? evaluations : evaluations.filter((item) => item.status === filter);
  const selected = visible.find((item) => item.id === selectedId) ?? visible[0];
  const student = studentById(api.students, selected?.studentId);
  const isSchool = student?.modality === 'SCHOOL_SUPPORT';
  const resultPalette =
    selected?.effectiveGrade !== undefined && selected.effectiveGrade >= PROVISIONAL_PASSING_GRADE
      ? categories.green
      : categories.red;

  const tiles: {
    caption: string;
    key: Filter;
    kind: 'chart' | 'clipboard' | 'flame' | 'badge';
    label: string;
    palette: { base: string; ink: string; soft: string };
  }[] = [
    { caption: 'Entregas', key: 'ALL', kind: 'chart', label: 'Todas', palette: BRAND },
    {
      caption: 'Consulta libre',
      key: 'AI_GRADED',
      kind: 'clipboard',
      label: 'Por IA',
      palette: status.ai,
    },
    {
      caption: 'Obligatoria',
      key: 'REVIEW_REQUESTED',
      kind: 'flame',
      label: 'En revisión',
      palette: categories.red,
    },
    {
      caption: 'Nota corregida',
      key: 'TEACHER_CORRECTED',
      kind: 'badge',
      label: 'Corregidas',
      palette: categories.green,
    },
  ];

  const list = (
    <Card style={[styles.listCard, !isNarrow && styles.fill]}>
      <Text style={styles.sectionTitle}>Entregas · más recientes primero</Text>
      {visible.length === 0 ? (
        <PanelState
          compact
          message="No hay evaluaciones para este filtro."
          title="Sin evaluaciones"
          visual="clipboard"
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          nestedScrollEnabled
          style={!isNarrow && styles.fill}
        >
          {visible.map((item) => {
            const itemStudent = studentById(api.students, item.studentId);
            const meta = evaluationStatusMeta[item.status];
            const visual = subjectVisual(subjectOf(item));
            return (
              <StudentRow
                key={item.id}
                meta={<Tag label={meta.label} tone={meta.color} />}
                onPress={() => setSelectedId(item.id)}
                right={<GradeRing value={item.effectiveGrade ?? item.aiGrade} />}
                selected={item.id === selected?.id}
                subtitle={`${itemStudent?.name ?? 'Estudiante'} · ${shortDate(item.submittedAt)}`}
                thumb={
                  <CourseBanner
                    compact
                    color={visual.color}
                    icon={visual.icon}
                    style={styles.thumb}
                    uid={`ev-${item.id}`}
                  />
                }
                title={item.title}
              />
            );
          })}
        </ScrollView>
      )}
    </Card>
  );

  const detail = selected ? (
    <Card style={[styles.panel, styles.fill]}>
      <ScrollView
        contentContainerStyle={styles.detailScroll}
        nestedScrollEnabled
        style={styles.fill}
      >
        <DetailBanner
          course={subjectVisual(subjectOf(selected))}
          height={104}
          pill={{
            color: status[evaluationStatusMeta[selected.status].color].ink,
            label: evaluationStatusMeta[selected.status].label,
          }}
          uid={`eval-${selected.id}`}
        />
        <View style={styles.head}>
          <Text style={styles.title}>{selected.title}</Text>
          <Text style={styles.muted}>
            {student?.name ?? 'Estudiante'} · {student ? modalityMeta[student.modality].label : '—'}
          </Text>
          <View style={styles.chips}>
            <Tag label={selected.topic} />
            <Tag
              icon={Repeat}
              label={`${selected.attemptCount} ${selected.attemptCount === 1 ? 'intento' : 'intentos'}`}
            />
            <Tag icon={CalendarClock} label={relativeTime(selected.submittedAt, api.now)} />
          </View>
        </View>

        <View style={[styles.result, { backgroundColor: resultPalette.soft }]}>
          <SoftScene base={resultPalette.base} />
          <GradeRing size={72} value={selected.effectiveGrade} />
          <View style={styles.resultText}>
            <Text style={styles.blockTitle}>
              {isSchool ? 'Nota de práctica vigente' : 'Nota vigente'}
            </Text>
            <Text style={styles.body}>
              Original de IA:{' '}
              {selected.aiGrade === undefined ? '—' : `${formatGrade(selected.aiGrade)}/20`}
              {selected.corrections.length > 0 ? ' · corregida por docente' : ''}
            </Text>
            {isSchool && (
              <Text style={styles.note}>No es una calificación oficial del colegio.</Text>
            )}
          </View>
        </View>

        <Block title="Evidencia de entrega">
          <Raised3D depth={3} faceStyle={styles.evidence} radius={radius.chip} variant="white">
            <View style={styles.evidenceIcon}>
              <FileText color={categories.red.ink} size={16} strokeWidth={2.2} />
            </View>
            <Text numberOfLines={1} style={styles.evidenceText}>
              {selected.evidenceLabel}
            </Text>
          </Raised3D>
        </Block>

        <Block title="Retroalimentación de la IA">
          <View style={styles.feedback}>
            <Raised3D depth={2} faceStyle={styles.aiAvatar} variant="primary">
              <Sparkles color={brand.onBlue} size={14} strokeWidth={2.2} />
            </Raised3D>
            <Text style={[styles.body, styles.flex]}>{selected.aiFeedback}</Text>
          </View>
        </Block>

        {selected.corrections.length > 0 && (
          <Block title="Historial de correcciones">
            {selected.corrections.map((correction) => (
              <Raised3D
                key={`${correction.at}-${correction.grade}`}
                depth={3}
                faceStyle={styles.history}
                radius={radius.chip}
                variant="white"
              >
                <GradeRing size={44} value={correction.grade} />
                <View style={styles.flex}>
                  <Text style={styles.body}>{correction.reason}</Text>
                  <Text style={styles.muted}>Docente demo · {shortDate(correction.at)}</Text>
                </View>
              </Raised3D>
            ))}
          </Block>
        )}
        {selected.status === 'REVIEW_REQUESTED' && (
          <Notice icon={Pencil} tone="waiting">
            Este caso requiere tu revisión: confirma la nota de la IA o corrígela con un motivo.
          </Notice>
        )}
      </ScrollView>
      <ActionRow>
        {student && navigate && (
          <ActionButton
            icon={UserRound}
            label="Expediente"
            onPress={() => navigate('students', { profileTab: 'tasks', studentId: student.id })}
            style={styles.flex}
          />
        )}
        <ActionButton
          icon={Pencil}
          label="Corregir calificación"
          onPress={() => setEditing(true)}
          style={styles.flex}
          variant="primary"
        />
      </ActionRow>
      {editing && (
        <CorrectionModal
          evaluation={selected}
          isSchool={isSchool}
          onClose={() => setEditing(false)}
        />
      )}
    </Card>
  ) : (
    <Card style={styles.fill}>
      <PanelState
        message="Selecciona una entrega de la lista."
        title="Sin selección"
        visual="clipboard"
      />
    </Card>
  );

  const body = (
    <>
      <BackBar label={backLabel} onBack={onBack} />
      <View accessibilityRole="tablist" style={[styles.row, isNarrow && styles.wrap]}>
        {tiles.map(({ key, ...tile }, index) => (
          <FadeIn key={key} delay={STAGGER * index} style={[styles.fill, isNarrow && styles.half]}>
            <SceneStatTile
              {...tile}
              compact
              onPress={() => {
                setFilter(key);
                setSelectedId(undefined);
              }}
              selected={filter === key}
              value={countOf(key)}
            />
          </FadeIn>
        ))}
      </View>
      <View style={[styles.row, !isNarrow && styles.fill, isNarrow && styles.stack]}>
        <FadeIn delay={STAGGER * 4} style={[styles.listColumn, isNarrow && styles.full]}>
          {list}
        </FadeIn>
        <FadeIn delay={STAGGER * 5} style={[styles.detailColumn, isNarrow && styles.narrowPanel]}>
          {detail}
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
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  half: { flexBasis: '45%' },
  stack: { flexDirection: 'column' },
  full: { width: '100%' },
  narrowPanel: { height: 660, width: '100%' },
  listColumn: { flex: 1.15, minWidth: 0 },
  detailColumn: { flex: 1, minWidth: 0 },
  listCard: { gap: 8, padding: spacing.md },
  list: { gap: 6 },
  sectionTitle: {
    color: colors.textMuted,
    fontFamily: fontFamily.bold,
    fontSize: 12,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.xs,
    textTransform: 'uppercase',
  },
  thumb: { height: 56, width: 56 },
  ringValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13 },
  ringValueLarge: { fontSize: 20 },
  panel: { gap: spacing.md, padding: 12 },
  detailScroll: { gap: spacing.md, paddingBottom: spacing.sm },
  head: { gap: 6, paddingHorizontal: 6 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 20, letterSpacing: -0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  note: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    fontStyle: 'italic',
  },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  blockTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  result: {
    alignItems: 'center',
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.md,
    marginHorizontal: 6,
    overflow: 'hidden',
    padding: 14,
  },
  resultText: { flex: 1, gap: 4 },
  evidence: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    height: 44,
    paddingHorizontal: 10,
  },
  evidenceIcon: {
    alignItems: 'center',
    backgroundColor: categories.red.soft,
    borderRadius: 8,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  evidenceText: { color: colors.text, flexShrink: 1, fontFamily: fontFamily.medium, fontSize: 13 },
  feedback: { alignItems: 'flex-start', flexDirection: 'row', gap: 10 },
  aiAvatar: { alignItems: 'center', height: 30, justifyContent: 'center', width: 30 },
  history: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 10 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  facts: { flexDirection: 'row', gap: spacing.sm },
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
    gap: 12,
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
  sheetTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 18 },
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  label: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    height: 52,
    paddingHorizontal: 14,
  },
  inputError: { borderColor: colors.danger },
  textarea: { height: 88, paddingTop: 12, textAlignVertical: 'top' },
  error: { color: colors.danger, fontFamily: fontFamily.medium, fontSize: 13 },
});
