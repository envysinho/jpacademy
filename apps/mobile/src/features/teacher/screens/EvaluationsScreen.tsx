import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CheckCircle2, ClipboardCheck, FileText, Pencil, Sparkles } from 'lucide-react-native';

import type { EvaluationStatus, StudentSummary } from '@academy/shared';
import { Card } from '@/components/Card';
import { IconChip } from '@/components/IconChip';
import { brand, categories, colors, fontFamily, radius, spacing } from '@/theme';

import { useTeacherPortalSession } from '../data/TeacherPortalSession';

type Filter = 'ALL' | EvaluationStatus;

const filterLabels: Record<Filter, string> = {
  AI_GRADED: 'Evaluadas por IA',
  ALL: 'Todas',
  REVIEW_REQUESTED: 'Requieren revisión',
  TEACHER_CORRECTED: 'Corregidas por docente',
};

function modalityLabel(modality: StudentSummary['modality']) {
  return modality === 'REINFORCEMENT' ? 'Reforzamiento' : 'Acompañamiento escolar';
}

function statusLabel(status: EvaluationStatus) {
  if (status === 'REVIEW_REQUESTED') return 'Revisión solicitada';
  return status === 'TEACHER_CORRECTED' ? 'Corregida por docente' : 'Calificada por IA';
}

/** Supervisión y corrección local: las notas no representan registros oficiales. */
export function EvaluationsScreen() {
  const { correctEvaluation, error, isLoading, snapshot } = useTeacherPortalSession();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [selectedId, setSelectedId] = useState<string>();
  const [grade, setGrade] = useState('');
  const [reason, setReason] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const evaluations = useMemo(() => snapshot?.evaluations ?? [], [snapshot]);
  const students = snapshot?.students ?? [];
  const counts = useMemo(
    () => ({
      AI_GRADED: evaluations.filter((item) => item.status === 'AI_GRADED').length,
      REVIEW_REQUESTED: evaluations.filter((item) => item.status === 'REVIEW_REQUESTED').length,
      TEACHER_CORRECTED: evaluations.filter((item) => item.status === 'TEACHER_CORRECTED').length,
    }),
    [evaluations],
  );
  const visible =
    filter === 'ALL' ? evaluations : evaluations.filter((item) => item.status === filter);
  const selected = evaluations.find((item) => item.id === selectedId) ?? visible[0];
  const student = students.find((item) => item.id === selected?.studentId);

  const beginCorrection = () => {
    if (!selected) return;
    setGrade(String(selected.effectiveGrade ?? selected.aiGrade ?? ''));
    setReason('');
    setIsEditing(true);
  };

  const saveCorrection = async () => {
    if (!selected) return;
    try {
      await correctEvaluation(selected.id, {
        grade: Number(grade),
        reason,
        teacherId: 'demo-teacher',
      });
      setIsEditing(false);
    } catch (cause: unknown) {
      Alert.alert(
        'No se pudo guardar',
        cause instanceof Error ? cause.message : 'Revisa los datos.',
      );
    }
  };

  if (isLoading) return <ScreenState text="Cargando evaluaciones demo…" />;
  if (!selected && visible.length === 0)
    return <ScreenState text="No hay evaluaciones para este filtro." />;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Evaluaciones</Text>
          <Text style={styles.subtitle}>Supervisión de calificaciones generadas por IA · demo</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat label="Evaluadas por IA" value={counts.AI_GRADED} icon={Sparkles} />
        <Stat
          label="Requieren revisión"
          value={counts.REVIEW_REQUESTED}
          icon={ClipboardCheck}
          accent="orange"
        />
        <Stat
          label="Corregidas"
          value={counts.TEACHER_CORRECTED}
          icon={CheckCircle2}
          accent="green"
        />
      </View>

      <View style={styles.filters}>
        {(Object.keys(filterLabels) as Filter[]).map((key) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === key }}
            key={key}
            onPress={() => setFilter(key)}
            style={[styles.filter, filter === key && styles.filterActive]}
          >
            <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>
              {filterLabels[key]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.body}>
        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Entregas</Text>
          <ScrollView
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {visible.map((item) => {
              const itemStudent = students.find((candidate) => candidate.id === item.studentId);
              const active = selected?.id === item.id;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  key={item.id}
                  onPress={() => {
                    setSelectedId(item.id);
                    setIsEditing(false);
                  }}
                  style={[styles.listItem, active && styles.listItemActive]}
                >
                  <View style={styles.listItemTop}>
                    <Text numberOfLines={1} style={styles.listTitle}>
                      {itemStudent?.name ?? 'Estudiante'}
                    </Text>
                    <Grade value={item.effectiveGrade ?? item.aiGrade} />
                  </View>
                  <Text numberOfLines={1} style={styles.listSubtitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.listMeta}>{statusLabel(item.status)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Card>

        {selected && (
          <ScrollView contentContainerStyle={styles.detailContent} style={styles.detail}>
            <Card>
              <View style={styles.detailHeading}>
                <IconChip icon={FileText} />
                <View style={styles.detailTitleWrap}>
                  <Text style={styles.cardTitle}>{selected.title}</Text>
                  <Text style={styles.muted}>
                    {student?.name} · {student ? modalityLabel(student.modality) : '—'}
                  </Text>
                </View>
              </View>
              <Text style={styles.topic}>{selected.topic}</Text>
              <View style={styles.evidence}>
                <FileText color={brand.blueDeep} size={18} />
                <Text style={styles.evidenceText}>{selected.evidenceLabel}</Text>
              </View>
              <Text style={styles.sectionLabel}>Retroalimentación de IA</Text>
              <Text style={styles.bodyText}>{selected.aiFeedback}</Text>
              <Text style={styles.attempts}>
                {selected.attemptCount} intento{selected.attemptCount === 1 ? '' : 's'} · datos
                simulados
              </Text>
            </Card>

            <Card>
              <View style={styles.gradeRow}>
                <View>
                  <Text style={styles.sectionLabel}>Nota original de IA</Text>
                  <Text style={styles.originalGrade}>{selected.aiGrade ?? '—'} / 20</Text>
                </View>
                <View style={styles.currentGradeBox}>
                  <Text style={styles.sectionLabel}>Nota vigente</Text>
                  <Text style={styles.currentGrade}>{selected.effectiveGrade ?? '—'} / 20</Text>
                </View>
              </View>

              {isEditing ? (
                <View style={styles.form}>
                  <Text style={styles.sectionLabel}>Corrección demo</Text>
                  <TextInput
                    accessibilityLabel="Nueva calificación entre 0 y 20"
                    keyboardType="decimal-pad"
                    maxLength={5}
                    onChangeText={setGrade}
                    placeholder="Nueva nota (0–20)"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    value={grade}
                  />
                  <TextInput
                    accessibilityLabel="Motivo de corrección"
                    multiline
                    onChangeText={setReason}
                    placeholder="Motivo de la corrección"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, styles.reasonInput]}
                    value={reason}
                  />
                  <View style={styles.formActions}>
                    <Pressable onPress={() => setIsEditing(false)} style={styles.secondaryButton}>
                      <Text style={styles.secondaryText}>Cancelar</Text>
                    </Pressable>
                    <Pressable onPress={() => void saveCorrection()} style={styles.primaryButton}>
                      <Text style={styles.primaryText}>Guardar corrección</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={beginCorrection}
                  style={styles.primaryButton}
                >
                  <Pencil color={brand.onBlue} size={17} />
                  <Text style={styles.primaryText}>Corregir calificación</Text>
                </Pressable>
              )}
            </Card>

            {selected.corrections.length > 0 && (
              <Card>
                <Text style={styles.cardTitle}>Historial de correcciones</Text>
                {selected.corrections.map((correction) => (
                  <View key={`${correction.at}-${correction.grade}`} style={styles.historyItem}>
                    <Grade value={correction.grade} />
                    <View style={styles.historyText}>
                      <Text style={styles.bodyText}>{correction.reason}</Text>
                      <Text style={styles.muted}>
                        Docente demo · {new Date(correction.at).toLocaleDateString('es-PE')}
                      </Text>
                    </View>
                  </View>
                ))}
              </Card>
            )}
            {error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error.message}
              </Text>
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function Stat({
  accent = 'blue',
  icon,
  label,
  value,
}: {
  accent?: 'blue' | 'green' | 'orange';
  icon: typeof Sparkles;
  label: string;
  value: number;
}) {
  const palette =
    accent === 'blue'
      ? { base: brand.blue, soft: brand.blueSoft, ink: brand.blueDeep }
      : categories[accent];
  const Icon = icon;
  return (
    <Card style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: palette.soft }]}>
        <Icon color={palette.ink} size={20} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

function Grade({ value }: { value: number | undefined }) {
  return (
    <View style={styles.gradePill}>
      <Text style={styles.gradeText}>{value ?? '—'} / 20</Text>
    </View>
  );
}

function ScreenState({ text }: { text: string }) {
  return (
    <View style={styles.state}>
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: spacing.lg },
  header: { marginBottom: spacing.md },
  title: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  subtitle: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13, marginTop: 4 },
  stats: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  stat: { flex: 1, padding: spacing.md },
  statIcon: {
    alignItems: 'center',
    borderRadius: radius.chip,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  statValue: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 25,
    marginTop: spacing.sm,
  },
  statLabel: { color: colors.textMuted, fontFamily: fontFamily.medium, fontSize: 12, marginTop: 2 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  filter: {
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    minHeight: 40,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  filterActive: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  filterText: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 12 },
  filterTextActive: { color: brand.blueDeep },
  body: { flex: 1, flexDirection: 'row', gap: spacing.md, minHeight: 0 },
  listCard: { flexBasis: 300, maxWidth: 340, padding: spacing.md },
  cardTitle: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  listContent: { gap: spacing.sm, paddingTop: spacing.md },
  listItem: { borderColor: colors.border, borderRadius: radius.chip, borderWidth: 1, padding: 12 },
  listItemActive: { backgroundColor: brand.blueSoft, borderColor: brand.blue },
  listItemTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  listTitle: { color: colors.text, flex: 1, fontFamily: fontFamily.bold, fontSize: 13 },
  listSubtitle: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    marginTop: 5,
  },
  listMeta: { color: brand.blueDeep, fontFamily: fontFamily.semibold, fontSize: 11, marginTop: 6 },
  detail: { flex: 1 },
  detailContent: { gap: spacing.md, paddingBottom: spacing.xl },
  detailHeading: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  detailTitleWrap: { flex: 1 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12, marginTop: 3 },
  topic: {
    color: brand.blueDeep,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    marginTop: spacing.md,
  },
  evidence: {
    alignItems: 'center',
    backgroundColor: colors.track,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: 12,
  },
  evidenceText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  sectionLabel: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 11,
    letterSpacing: 0.3,
    marginTop: spacing.md,
    textTransform: 'uppercase',
  },
  bodyText: {
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing.xs,
  },
  attempts: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: 12,
    marginTop: spacing.md,
  },
  gradeRow: { flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between' },
  originalGrade: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 25,
    marginTop: 3,
  },
  currentGradeBox: { alignItems: 'flex-end' },
  currentGrade: {
    color: categories.green.ink,
    fontFamily: fontFamily.extrabold,
    fontSize: 25,
    marginTop: 3,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: brand.blueDeep,
    borderRadius: radius.chip,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.md,
  },
  primaryText: { color: brand.onBlue, fontFamily: fontFamily.bold, fontSize: 13 },
  form: { marginTop: spacing.md },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    marginTop: spacing.sm,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  reasonInput: { minHeight: 82, paddingTop: 10, textAlignVertical: 'top' },
  formActions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
  secondaryButton: {
    alignItems: 'center',
    borderColor: colors.borderStrong,
    borderRadius: radius.chip,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.md,
  },
  secondaryText: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13 },
  gradePill: {
    backgroundColor: categories.green.soft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gradeText: { color: categories.green.ink, fontFamily: fontFamily.bold, fontSize: 11 },
  historyItem: {
    alignItems: 'flex-start',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  historyText: { flex: 1 },
  error: { color: colors.danger, fontFamily: fontFamily.medium, fontSize: 12 },
  state: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
