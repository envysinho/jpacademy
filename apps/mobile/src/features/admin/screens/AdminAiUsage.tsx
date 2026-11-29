import {
  BellRing,
  Bot,
  ChartColumn,
  Coins,
  Layers,
  Pencil,
  Scale,
  ShieldAlert,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import type { Clay3DKind } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { ProgressBar } from '@/components/ProgressBar';
import { SceneStatTile } from '@/components/SceneStatTile';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { ActionButton } from '@/features/teacher/components/ActionButton';
import { BackBar } from '@/features/teacher/components/BackBar';
import { BarChart3D } from '@/features/teacher/components/BarChart3D';
import { DemoTag, Tag } from '@/features/teacher/components/Chips';
import {
  CardLabel,
  CardValue,
  HeaderRow,
  SceneCard,
} from '@/features/teacher/components/ModuleHeader';
import { Notice } from '@/features/teacher/components/Notice';
import { SegmentedTabs } from '@/features/teacher/components/SegmentedTabs';
import { usePersistentState } from '@/features/teacher/ui/moduleState';
import { clock, dayLabel } from '@/features/teacher/ui/time';
import { categories, colors, fontFamily, radius, spacing, status } from '@/theme';

import { BRAND, Footnote, Row3D } from '../components/AdminParts';
import type { AiUsageEvent, Modality } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import {
  aiPeriodLabels,
  aiComparedLabels,
  aiRange,
  dailySeries,
  FEATURE_ORDER,
  featureMeta,
  formatCount,
  formatTokens,
  formatUsd,
  formatVariation,
  groupUsage,
  inRange,
  interactionLabels,
  rateTable,
  summarize,
  variation,
  type AiPeriod,
  type UsageSummary,
} from '../ui/aiUsage';
import type { AiView } from '../ui/navigation';
import { byId } from '../ui/selectors';

import { AiHistoryView, AiStudentDetail, AiStudentsView, AiTeachersView } from './AiUsageLists';
import type { AdminScreenProps } from './AdminPortalScreen';

const GOLD = categories.orange;
const PERIODS: AiPeriod[] = ['today', 'week', 'month'];
const VIEWS: { key: AiView; label: string }[] = [
  { key: 'summary', label: 'Resumen' },
  { key: 'distribution', label: 'Distribución' },
  { key: 'students', label: 'Por estudiante' },
  { key: 'teachers', label: 'Por docente' },
  { key: 'limits', label: 'Límites y alertas' },
  { key: 'history', label: 'Historial' },
];
const NARROW = 860;

/** Datos del periodo elegido, compartidos por todas las vistas. */
export function useAiData(period: AiPeriod) {
  const api = useAdminPortal();
  return useMemo(() => {
    const rates = rateTable(api.ai.models);
    const range = aiRange(period, api.now);
    const month = aiRange('month', api.now);
    const events = api.ai.events.filter((event) => inRange(event, range.start, range.end));
    const previous = api.ai.events.filter((event) =>
      inRange(event, range.prevStart, range.prevEnd),
    );
    const monthEvents = api.ai.events.filter((event) => inRange(event, month.start, month.end));
    return {
      events,
      month: summarize(monthEvents, rates),
      monthEvents,
      previous: summarize(previous, rates),
      range,
      rates,
      summary: summarize(events, rates),
    };
  }, [api, period]);
}

export type AiData = ReturnType<typeof useAiData>;

/**
 * Uso de IA y tokens (exclusivo del administrador): cuánto se consume, dónde y cuánto cuesta.
 * Tokens y dinero son métricas separadas; el costo se calcula con la tarifa configurada de
 * cada modelo; el consumo se atribuye a un único estudiante (o al sistema). Sin bloqueos
 * automáticos: la política está pendiente.
 */
export function AdminAiUsage({ backLabel, navigate, onBack, params }: AdminScreenProps) {
  const [view, setView] = usePersistentState<AiView>('ai.view', params.aiView ?? 'summary');
  const [period, setPeriod] = usePersistentState<AiPeriod>('ai.period', params.aiPeriod ?? 'month');
  const [width, setWidth] = useState(0);
  const narrow = width > 0 && width < NARROW;
  const data = useAiData(period);

  if (params.aiStudentId) {
    return (
      <AiStudentDetail
        backLabel={backLabel}
        navigate={navigate}
        onBack={onBack}
        period={period}
        setPeriod={setPeriod}
        studentId={params.aiStudentId}
      />
    );
  }

  const header = (
    <View style={styles.header}>
      <BackBar label={backLabel} onBack={onBack} />
      <SegmentedTabs
        accessibilityLabel="Vistas de Uso de IA"
        fill
        onChange={setView}
        options={VIEWS}
        value={view}
      />
      <View style={styles.toolbar}>
        <SegmentedTabs
          accessibilityLabel="Periodo"
          onChange={setPeriod}
          options={PERIODS.map((key) => ({ key, label: aiPeriodLabels[key] }))}
          value={period}
        />
        <DemoTag label="Tarifas y consumo simulados" />
      </View>
    </View>
  );

  if (view === 'students' || view === 'history' || view === 'teachers') {
    return (
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.screen}>
        {header}
        <View style={styles.fill}>
          {view === 'students' ? (
            <AiStudentsView data={data} navigate={navigate} params={params} />
          ) : view === 'teachers' ? (
            <AiTeachersView data={data} narrow={narrow} navigate={navigate} period={period} />
          ) : (
            <AiHistoryView data={data} navigate={navigate} />
          )}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.fill}
    >
      {header}
      {view === 'distribution' ? (
        <DistributionView data={data} narrow={narrow} />
      ) : view === 'limits' ? (
        <LimitsView data={data} navigate={navigate} />
      ) : (
        <SummaryView data={data} narrow={narrow} onView={setView} period={period} />
      )}
    </ScrollView>
  );
}

// ── Resumen ─────────────────────────────────────────────────────────────────

function SummaryView({
  data,
  narrow,
  onView,
  period,
}: {
  data: AiData;
  narrow: boolean;
  onView: (view: AiView) => void;
  period: AiPeriod;
}) {
  const api = useAdminPortal();
  const { budget } = api.ai;
  const percent = (data.month.cost / budget.monthlyLimit) * 100;
  const remaining = Math.max(0, budget.monthlyLimit - data.month.cost);
  const costVariation = variation(data.summary.cost, data.previous.cost);
  const tokenVariation = variation(data.summary.total, data.previous.total);
  const series = dailySeries(data.events, data.rates, data.range.start, data.range.end).slice(
    period === 'month' ? -10 : -7,
  );

  return (
    <>
      <FadeIn>
        <HeaderRow>
          <SceneCard dominant kind="coin" palette={GOLD}>
            <CardLabel>Costo acumulado del mes · estimado</CardLabel>
            <CardValue value={formatUsd(data.month.cost)} />
            <View style={styles.budget}>
              <ProgressBar trackColor={colors.surface} value={Math.min(100, percent)} />
              <Text numberOfLines={1} style={styles.budgetText}>
                {Math.round(percent)} % del presupuesto de referencia (
                {formatUsd(budget.monthlyLimit)}) · restante {formatUsd(remaining)}
              </Text>
            </View>
          </SceneCard>
          <SceneCard kind="ai" palette={status.ai}>
            <CardLabel>{`Tokens · ${aiPeriodLabels[period]}`}</CardLabel>
            <CardValue unit="tokens" value={formatTokens(data.summary.total)} />
            <Text numberOfLines={1} style={styles.cardLine}>
              {formatVariation(tokenVariation)} {aiComparedLabels[period]}
            </Text>
          </SceneCard>
        </HeaderRow>
      </FadeIn>

      <View style={[styles.row, narrow && styles.wrap]}>
        {[
          {
            caption: 'Tokens de entrada',
            kind: 'chat' as const,
            label: 'Entrada (input)',
            palette: BRAND,
            value: formatTokens(data.summary.input),
          },
          {
            caption: 'Tokens de salida',
            kind: 'chat' as const,
            label: 'Salida (output)',
            palette: status.ai,
            value: formatTokens(data.summary.output),
          },
          {
            caption: `US$ estimados · ${aiPeriodLabels[period]}`,
            kind: 'coin' as const,
            label: 'Costo del periodo',
            palette: GOLD,
            value: formatUsd(data.summary.cost).replace('US$ ', ''),
          },
          {
            caption: aiComparedLabels[period].replace(/^f/, 'F'),
            kind: 'chart' as const,
            label: 'Variación del costo',
            palette:
              costVariation !== undefined && costVariation > 20 ? categories.red : categories.green,
            value: formatVariation(costVariation),
          },
        ].map((tile) => (
          <View key={tile.label} style={[styles.fill, narrow && styles.half]}>
            <SceneStatTile chevron={false} compact variant="filter" {...tile} />
          </View>
        ))}
      </View>

      <View style={[styles.row, narrow && styles.stack]}>
        <Card style={[styles.card, styles.wide]}>
          <CardHeader
            clay={{ kind: 'coin', palette: GOLD }}
            icon={Coins}
            title="Costo diario estimado"
          />
          <Text style={styles.caption}>
            US$ por día ·{' '}
            {period === 'month'
              ? 'últimos 10 días del mes'
              : period === 'week'
                ? 'últimos 7 días'
                : 'hoy'}
          </Text>
          <BarChart3D
            data={series.map((item) => ({
              display: item.cost.toFixed(1).replace('.', ','),
              label: String(Number(item.day.slice(8, 10))),
              value: item.cost,
            }))}
            height={150}
            palette={GOLD}
          />
        </Card>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'ai', palette: status.ai }}
            icon={Layers}
            title="Por funcionalidad"
          />
          <FeatureBars data={data} limit={5} />
          <ActionButton
            icon={ChartColumn}
            label="Ver distribución"
            onPress={() => onView('distribution')}
          />
        </Card>
      </View>

      <Card style={styles.card}>
        <CardHeader
          clay={{ kind: 'badge', palette: BRAND }}
          icon={Scale}
          title="Conciliación de tokens y costos"
        />
        <View style={[styles.row, narrow && styles.wrap]}>
          <Reconcile
            label="Tokens registrados internamente"
            value={`${formatCount(data.summary.total)} tokens`}
          />
          <Reconcile
            label="Tokens reportados por el proveedor"
            muted
            value={
              api.ai.provider.reportedTokens === undefined
                ? 'No disponible en la demo'
                : formatCount(api.ai.provider.reportedTokens)
            }
          />
          <Reconcile
            label="Costo calculado por la plataforma"
            value={formatUsd(data.summary.cost)}
          />
          <Reconcile
            label="Costo facturado por el proveedor"
            muted
            value={
              api.ai.provider.billedCost === undefined
                ? 'No disponible en la demo'
                : formatUsd(api.ai.provider.billedCost)
            }
          />
        </View>
        <Footnote>
          {data.summary.events} eventos en el periodo · {data.summary.estimated} con tokens
          estimados por la plataforma · {data.summary.failed} fallidos. El costo se calcula con la
          tarifa configurada de cada modelo; no es una factura.
        </Footnote>
      </Card>
    </>
  );
}

function Reconcile({ label, muted, value }: { label: string; muted?: boolean; value: string }) {
  return (
    <View style={styles.reconcile}>
      <Text style={styles.caption}>{label}</Text>
      <Text style={[styles.reconcileValue, muted && styles.mutedValue]}>{value}</Text>
    </View>
  );
}

/** Barras horizontales 3D por funcionalidad (participación en el costo). */
export function FeatureBars({ data, limit }: { data: AiData; limit?: number }) {
  const groups = groupUsage(data.events, data.rates, (event) => event.feature);
  const total = data.summary.cost || 1;
  return (
    <View style={styles.bars}>
      {FEATURE_ORDER.map((feature) => groups.find((group) => group.key === feature))
        .filter((group): group is (typeof groups)[number] => Boolean(group))
        .slice(0, limit)
        .map((group) => (
          <ShareBar
            key={group.key}
            caption={`${formatTokens(group.total)} tokens · ${group.events} interacciones`}
            label={featureMeta[group.key].label}
            share={group.cost / total}
            value={formatUsd(group.cost)}
          />
        ))}
    </View>
  );
}

export function ShareBar({
  caption,
  label,
  palette = status.ai,
  share,
  value,
}: {
  caption: string;
  label: string;
  palette?: { base: string; ink: string };
  share: number;
  value: string;
}) {
  return (
    <View
      accessibilityLabel={`${label}: ${value}, ${Math.round(share * 100)} %`}
      style={styles.share}
    >
      <View style={styles.shareHeader}>
        <Text numberOfLines={1} style={styles.shareLabel}>
          {label}
        </Text>
        <Text style={styles.shareValue}>{value}</Text>
        <Text style={styles.sharePercent}>{Math.round(share * 100)} %</Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.edge,
            { backgroundColor: palette.ink, width: `${Math.max(2, share * 100)}%` },
          ]}
        >
          <View style={[styles.face, { backgroundColor: palette.base }]} />
        </View>
      </View>
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

// ── Distribución ────────────────────────────────────────────────────────────

function GroupCard<K extends string>({
  data,
  icon,
  keyOf,
  kind,
  labelOf,
  palette,
  subtitleOf,
  title,
}: {
  data: AiData;
  icon: typeof Layers;
  keyOf: (event: AiUsageEvent) => K | undefined;
  kind: Clay3DKind;
  labelOf: (key: K) => string;
  palette: { base: string; ink: string; soft: string };
  subtitleOf?: (key: K, group: UsageSummary) => string;
  title: string;
}) {
  const groups = groupUsage(data.events, data.rates, keyOf);
  const total = data.summary.cost || 1;
  return (
    <Card style={[styles.card, styles.fill]}>
      <CardHeader clay={{ kind, palette }} icon={icon} title={title} />
      <View style={styles.bars}>
        {groups.map((group) => (
          <ShareBar
            key={group.key}
            caption={
              subtitleOf?.(group.key, group) ??
              `${formatTokens(group.input)} entrada · ${formatTokens(group.output)} salida · ${group.events} interacciones`
            }
            label={labelOf(group.key)}
            palette={palette}
            share={group.cost / total}
            value={formatUsd(group.cost)}
          />
        ))}
        {groups.length === 0 && <Text style={styles.caption}>Sin consumo en el periodo.</Text>}
      </View>
    </Card>
  );
}

function DistributionView({ data, narrow }: { data: AiData; narrow: boolean }) {
  const api = useAdminPortal();
  const modalityOf = (event: AiUsageEvent): Modality | 'SYSTEM' =>
    byId(api.students, event.studentId)?.modality ?? 'SYSTEM';
  const modalityLabels: Record<Modality | 'SYSTEM', string> = {
    REINFORCEMENT: 'Reforzamiento académico',
    SCHOOL_SUPPORT: 'Acompañamiento escolar',
    SYSTEM: 'Sistema (sin estudiante)',
  };
  return (
    <>
      <View style={[styles.row, narrow && styles.stack]}>
        <GroupCard
          data={data}
          icon={Layers}
          keyOf={(event) => event.feature}
          kind="ai"
          labelOf={(key) => featureMeta[key].label}
          palette={status.ai}
          subtitleOf={(key, group) =>
            `${featureMeta[key].description} · ${formatTokens(group.total)} tokens`
          }
          title="Por funcionalidad"
        />
        <GroupCard
          data={data}
          icon={Bot}
          keyOf={(event) => event.modelId}
          kind="monitor"
          labelOf={(key) => data.rates.get(key)?.label ?? key}
          palette={BRAND}
          subtitleOf={(key, group) => {
            const rate = data.rates.get(key);
            return `${formatTokens(group.total)} tokens · tarifa demo ${rate ? `${formatUsd(rate.inputPerMillion)} / ${formatUsd(rate.outputPerMillion)}` : '—'} por M (entrada / salida)`;
          }}
          title="Por modelo"
        />
      </View>
      <View style={[styles.row, narrow && styles.stack]}>
        <GroupCard
          data={data}
          icon={ChartColumn}
          keyOf={modalityOf}
          kind="student"
          labelOf={(key) => modalityLabels[key]}
          palette={categories.orange}
          title="Por modalidad de estudiante"
        />
        <GroupCard
          data={data}
          icon={ChartColumn}
          keyOf={(event) => event.interaction}
          kind="chat"
          labelOf={(key) => interactionLabels[key]}
          palette={categories.green}
          title="Por tipo de interacción"
        />
      </View>
      <Footnote>
        Distribución calculada sobre eventos de consumo registrados. Los eventos con tokens
        estimados ({data.summary.estimated}) están incluidos y se señalan en el historial. Cada
        evento cuenta una vez.
      </Footnote>
    </>
  );
}

// ── Límites y alertas ───────────────────────────────────────────────────────

function LimitsView({ data, navigate }: { data: AiData; navigate: AdminScreenProps['navigate'] }) {
  const api = useAdminPortal();
  const { budget } = api.ai;
  const percent = (data.month.cost / budget.monthlyLimit) * 100;
  const daysElapsed = Math.max(1, Number(api.now.slice(8, 10)));
  const daysInMonth = new Date(
    Number(api.now.slice(0, 4)),
    Number(api.now.slice(5, 7)),
    0,
  ).getDate();
  const projection = (data.month.cost / daysElapsed) * daysInMonth;
  const levelTone = { critical: 'intervention', info: 'practicing', warning: 'waiting' } as const;
  const levelLabel = { critical: 'Crítica', info: 'Aviso', warning: 'Advertencia' } as const;

  return (
    <>
      <View style={styles.row}>
        <Card style={[styles.card, styles.fill]}>
          <CardHeader
            clay={{ kind: 'coin', palette: GOLD }}
            icon={Coins}
            title="Presupuesto mensual de referencia"
          />
          <View style={styles.budgetBig}>
            <Text style={styles.bigValue}>{formatUsd(data.month.cost)}</Text>
            <Text style={styles.caption}>
              de {formatUsd(budget.monthlyLimit)} · {Math.round(percent)} %
            </Text>
          </View>
          <ProgressBar trackColor={colors.track} value={Math.min(100, percent)} />
          <View style={styles.thresholds}>
            {budget.thresholds.map((threshold) => {
              const reached = percent >= threshold;
              return (
                <Tag
                  key={threshold}
                  label={`${threshold} % · ${reached ? 'alcanzado' : 'no alcanzado'}`}
                  tone={
                    reached
                      ? threshold >= 100
                        ? 'intervention'
                        : threshold >= 80
                          ? 'waiting'
                          : 'practicing'
                      : undefined
                  }
                />
              );
            })}
          </View>
          <Text style={styles.body}>
            Proyección a fin de mes (estimación lineal):{' '}
            <Text style={styles.strong}>{formatUsd(projection)}</Text>
            {projection > budget.monthlyLimit
              ? ' · superaría el presupuesto'
              : ' · dentro del presupuesto'}
          </Text>
          <View style={styles.actions}>
            <ActionButton
              disabled
              icon={Pencil}
              label="Editar presupuesto (pendiente)"
              onPress={() => undefined}
            />
            <ActionButton
              disabled
              icon={BellRing}
              label="Configurar umbrales (pendiente)"
              onPress={() => undefined}
            />
          </View>
        </Card>
      </View>
      <Notice icon={ShieldAlert} tone="waiting">
        Los umbrales solo avisan. Limitar o bloquear automáticamente el uso de IA (por academia,
        modalidad, estudiante o presupuesto global) queda pendiente de una política aprobada.
      </Notice>
      <Card style={styles.card}>
        <CardHeader
          clay={{ kind: 'flame', palette: categories.red }}
          icon={BellRing}
          title="Historial de alertas"
        />
        {api.ai.alerts.map((alert) => {
          const student = byId(api.students, alert.studentId);
          return (
            <Row3D
              key={alert.id}
              onPress={
                student
                  ? () => navigate('ai', { aiStudentId: student.id, aiView: 'limits' })
                  : undefined
              }
              right={<Tag label={levelLabel[alert.level]} tone={levelTone[alert.level]} />}
              subtitle={`${dayLabel(alert.at, api.now)}, ${clock(alert.at)} · ${student ? `${student.name} · ` : ''}${alert.detail}`}
              title={alert.title}
            />
          );
        })}
        {api.ai.alerts.length === 0 && <Text style={styles.caption}>Sin alertas registradas.</Text>}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  page: { gap: spacing.md, padding: spacing.lg },
  header: { gap: spacing.md },
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
  wide: { flex: 1.5, minWidth: 0 },
  half: { flexBasis: '45%' },
  row: { flexDirection: 'row', gap: spacing.md },
  wrap: { flexWrap: 'wrap' },
  stack: { flexDirection: 'column' },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  card: { gap: 12, padding: 20 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  body: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20 },
  strong: { fontFamily: fontFamily.bold },
  cardLine: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12.5 },
  budget: { gap: 4 },
  budgetText: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  budgetBig: { alignItems: 'baseline', flexDirection: 'row', gap: spacing.sm },
  bigValue: {
    color: colors.text,
    fontFamily: fontFamily.extrabold,
    fontSize: 30,
    letterSpacing: -0.8,
  },
  thresholds: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  reconcile: {
    backgroundColor: colors.track,
    borderRadius: radius.chip,
    flex: 1,
    gap: 4,
    minWidth: 180,
    padding: 12,
  },
  reconcileValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 15 },
  mutedValue: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 13 },
  bars: { gap: 12 },
  share: { gap: 4 },
  shareHeader: { alignItems: 'baseline', flexDirection: 'row', gap: spacing.sm },
  shareLabel: { color: colors.text, flex: 1, fontFamily: fontFamily.semibold, fontSize: 14 },
  shareValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  sharePercent: {
    color: colors.textMuted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    minWidth: 36,
    textAlign: 'right',
  },
  track: {
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    height: 14,
    overflow: 'hidden',
  },
  edge: { borderRadius: radius.pill, height: 14, paddingBottom: 3 },
  face: { borderRadius: radius.pill, flex: 1 },
});
