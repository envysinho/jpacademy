import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  ChevronRight,
  FlaskConical,
  UsersRound,
  Zap,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { Clay3DIcon, type Clay3DKind, type ClayPalette } from '@/components/Clay3DIcon';
import { FadeIn } from '@/components/FadeIn';
import { Raised3D } from '@/components/Raised3D';
import { CardHeader } from '@/features/dashboard/components/home/CardHeader';
import { BackBar } from '@/features/teacher/components/BackBar';
import { CountChip } from '@/features/teacher/components/CountChip';
import { PanelState } from '@/features/teacher/components/PanelState';
import { RECORD_GAP, RecordCard } from '@/features/teacher/components/RecordCard';
import { STATUS_ORDER, statusMeta } from '@/features/teacher/components/statusVisuals';
import { brand, categories, colors, fontFamily, radius, shadows, spacing, status } from '@/theme';

import {
  BRAND,
  FreshnessTag,
  KpiTile,
  presenceMeta,
  PRESENCE_ORDER,
} from '../components/AdminParts';
import type { AdminPortalApi } from '../data/adminContract';
import { useAdminPortal } from '../data/AdminPortalData';
import { aiRange, costOf, inRange, rateTable } from '../ui/aiUsage';
import type { AdminNavigate, AdminSection } from '../ui/navigation';
import {
  activeRequests,
  adminAlerts,
  NEEDS_ATTENTION,
  openAlert,
  pendingRequests,
  STALE_REVIEW_DAYS,
  type AdminAlert,
} from '../ui/selectors';

import type { AdminScreenProps } from './AdminPortalScreen';

const WHITE_CLAY = { base: colors.surface, ink: brand.blueSoft, soft: brand.blueSoft };
const STAGGER = 70;
const PREVIEW_MAX = 4;
const ALERT_FACE = 44;
const ALERT_ROW = ALERT_FACE + 3;
const ROW_GAP = 6;
const FOOTER_SPACE = 48;
const COMPACT_WIDTH = 1000;
const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function greeting(now: string) {
  const hour = Number(now.slice(11, 13));
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function longDate(now: string) {
  const weekday = WEEKDAYS[new Date(`${now.slice(0, 10)}T12:00:00Z`).getUTCDay()];
  return `${weekday} ${Number(now.slice(8, 10))} de ${MONTHS[Number(now.slice(5, 7)) - 1]}`;
}

const ALERT_VISUAL: Record<AdminAlert['kind'], Clay3DKind> = {
  ai: 'ai',
  evaluation: 'clipboard',
  operation: 'student',
  student: 'student',
  teacher: 'teacher',
};

/** Cifras del Inicio (todas derivadas del estado común). */
function homeFigures(api: AdminPortalApi) {
  const online = api.students.filter((student) => student.connection === 'ONLINE');
  const range = aiRange('month', api.now);
  const rates = rateTable(api.ai.models);
  const aiCost = api.ai.events
    .filter((event) => inRange(event, range.start, range.end))
    .reduce((sum, event) => sum + costOf(event, rates), 0);
  const pending = pendingRequests(api.requests);
  return {
    activeTeachers: api.teachers.filter(
      (teacher) => teacher.presence === 'AVAILABLE' || teacher.presence === 'ATTENDING',
    ).length,
    aiPercent: Math.round((aiCost / api.ai.budget.monthlyLimit) * 100),
    inAttention: activeRequests(api.requests).length,
    intervention: pending.filter((request) => request.reasonKind === 'AI_ESCALATION').length,
    online: online.length,
    pending: pending.length,
    review: api.evaluations.filter((item) => item.status === 'REVIEW_REQUESTED').length,
    total: api.students.length,
  };
}

/** Zona que mide su alto para decidir cuántas filas completas muestra (sin scroll). */
function Measured({ children }: { children: (height: number) => ReactNode }) {
  const [height, setHeight] = useState(0);
  return (
    <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={styles.fill}>
      {children(height)}
    </View>
  );
}

function fitRows(height: number) {
  const available = height - FOOTER_SPACE;
  if (available <= 0) return 0;
  return Math.max(
    0,
    Math.min(PREVIEW_MAX, Math.floor((available + ROW_GAP) / (ALERT_ROW + ROW_GAP))),
  );
}

function AlertRow({ alert, onPress }: { alert: AdminAlert; onPress: () => void }) {
  const palette = status[alert.tone];
  return (
    <Pressable
      accessibilityHint="Abre el detalle relacionado"
      accessibilityLabel={`${alert.title}. ${alert.detail}`}
      accessibilityRole="button"
      onPress={onPress}
    >
      {({ pressed }) => (
        <Raised3D
          depth={3}
          faceStyle={styles.alertRow}
          palette={palette}
          pressed={pressed}
          radius={radius.chip}
          variant={alert.tone === 'intervention' ? 'soft' : 'white'}
        >
          <View style={[styles.alertIcon, { backgroundColor: palette.soft }]}>
            <Clay3DIcon
              kind={ALERT_VISUAL[alert.kind]}
              palette={palette}
              shadow={false}
              size={30}
            />
          </View>
          <View style={styles.alertText}>
            <Text numberOfLines={1} style={styles.alertTitle}>
              {alert.title}
            </Text>
            <Text numberOfLines={1} style={styles.caption}>
              {alert.detail}
            </Text>
          </View>
          <ChevronRight color={colors.textMuted} size={16} strokeWidth={2.4} />
        </Raised3D>
      )}
    </Pressable>
  );
}

/** Pie de una vista previa: contexto + acceso al listado completo. */
function PreviewFooter({
  caption,
  label,
  onPress,
}: {
  caption: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.footer}>
      <Text numberOfLines={1} style={[styles.caption, styles.fill]}>
        {caption}
      </Text>
      <Pressable accessibilityRole="button" onPress={onPress}>
        {({ pressed }) => (
          <Raised3D
            depth={3}
            faceStyle={styles.footerButton}
            pressed={pressed}
            radius={radius.chip}
            variant="white"
          >
            <Text style={styles.link}>{label}</Text>
            <ChevronRight color={brand.blueDeep} size={16} strokeWidth={2.4} />
          </Raised3D>
        )}
      </Pressable>
    </View>
  );
}

/** Tarjeta azul destacada (mismo tratamiento que el Inicio del alumno y del docente). */
function AdminHero({
  api,
  figures,
  isCompact,
  onOpen,
}: {
  api: AdminPortalApi;
  figures: ReturnType<typeof homeFigures>;
  isCompact: boolean;
  onOpen: () => void;
}) {
  const subtitle =
    figures.pending > 0
      ? `${figures.pending} en espera · ${figures.inAttention} en atención ahora`
      : 'No hay solicitudes esperando en la academia.';
  const chips = [
    {
      icon: UsersRound,
      label: 'En línea',
      tint: categories.green.ink,
      value: `${figures.online}/${figures.total}`,
    },
    {
      icon: Zap,
      label: 'Docentes activos',
      tint: categories.orange.ink,
      value: `${figures.activeTeachers}/${api.teachers.length}`,
    },
    { icon: BellRing, label: 'IA del mes', tint: status.ai.ink, value: `${figures.aiPercent} %` },
  ];
  return (
    <LinearGradient
      colors={[brand.blue, brand.blueDeep, brand.blueNight]}
      end={{ x: 1, y: 1 }}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      style={styles.hero}
    >
      <View pointerEvents="none" style={styles.glow} />
      <View pointerEvents="none" style={[styles.heroObject, isCompact && styles.heroObjectCompact]}>
        <Clay3DIcon kind="chart" palette={WHITE_CLAY} size={isCompact ? 120 : 150} />
      </View>
      <Text pointerEvents="none" style={styles.symbol}>
        ∑
      </Text>
      <View style={styles.heroTop}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrow}>
            <CalendarDays color={brand.onBlueMuted} size={14} strokeWidth={2} />
            <Text style={styles.eyebrowText}>{longDate(api.now)} · Estado de la academia</Text>
          </View>
          <View style={styles.demo}>
            <FlaskConical color={brand.onBlue} size={12} strokeWidth={2.4} />
            <Text style={styles.demoText}>Entorno demo</Text>
          </View>
        </View>
        <Text style={styles.greeting}>{greeting(api.now)},</Text>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          numberOfLines={1}
          style={[styles.heroTitle, isCompact && styles.heroTitleCompact]}
        >
          Administrador demo
        </Text>
        <Text numberOfLines={2} style={styles.heroSubtitle}>
          {subtitle}
        </Text>
      </View>
      <View style={styles.heroBottom}>
        <View style={styles.chips}>
          {chips.map(({ icon: Icon, label, tint, value }) => (
            <View key={label} style={styles.chip}>
              <View style={styles.chipIcon}>
                <Icon color={tint} size={16} strokeWidth={2.2} />
              </View>
              <View>
                <Text style={styles.chipLabel}>{label}</Text>
                <Text style={styles.chipValue}>{value}</Text>
              </View>
            </View>
          ))}
        </View>
        <Pressable
          accessibilityLabel="Ver solicitudes en espera"
          accessibilityRole="button"
          onPress={onOpen}
        >
          {({ pressed }) => (
            <Raised3D depth={5} faceStyle={styles.heroAction} pressed={pressed} variant="white">
              <ArrowRight color={brand.blueDeep} size={26} strokeWidth={2.6} />
            </Raised3D>
          )}
        </Pressable>
      </View>
    </LinearGradient>
  );
}

/** Barra 3D apilada por estado (cada tramo = proporción de estudiantes). */
function StackedBar({ segments }: { segments: { color: string; ink: string; value: number }[] }) {
  const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.stack}
    >
      {segments
        .filter((item) => item.value > 0)
        .map((item, index) => (
          <View
            key={`${item.color}-${index}`}
            style={[styles.stackEdge, { backgroundColor: item.ink, flex: item.value / total }]}
          >
            <View style={[styles.stackFace, { backgroundColor: item.color }]}>
              <View style={styles.stackShine} />
            </View>
          </View>
        ))}
    </View>
  );
}

/** Leyenda pulsable: punto + etiqueta + cifra (el estado no depende solo del color). */
function LegendItem({
  color,
  label,
  onPress,
  value,
}: {
  color: string;
  label: string;
  onPress: () => void;
  value: number;
}) {
  return (
    <Pressable
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="button"
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.legendItem, pressed && styles.pressed]}
    >
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text numberOfLines={1} style={styles.legendLabel}>
        {label}
      </Text>
      <Text style={styles.legendValue}>{value}</Text>
    </Pressable>
  );
}

const SHORTCUTS: {
  kind: Clay3DKind;
  label: string;
  palette: ClayPalette;
  section: AdminSection;
}[] = [
  { kind: 'student', label: 'Estudiantes', palette: categories.orange, section: 'students' },
  { kind: 'teacher', label: 'Docentes', palette: categories.red, section: 'teachers' },
  { kind: 'headset', label: 'Atenciones', palette: status.attention, section: 'attention' },
  { kind: 'clipboard', label: 'Evaluaciones', palette: categories.orange, section: 'evaluations' },
  { kind: 'ai', label: 'Uso de IA', palette: status.ai, section: 'ai' },
  { kind: 'chart', label: 'Estadísticas', palette: BRAND, section: 'statistics' },
];

/** Listado completo de alertas (pantalla propia, «Ver todas» desde el Inicio). */
function AlertsView({ backLabel, navigate, onBack }: AdminScreenProps) {
  const api = useAdminPortal();
  const alerts = adminAlerts(api);
  return (
    <View style={styles.screen}>
      <BackBar label={backLabel ?? 'Volver a Inicio'} onBack={onBack} />
      <FadeIn style={styles.fill}>
        <Card style={styles.listCard}>
          <CardHeader
            clay={{ kind: 'flame', palette: categories.red }}
            icon={BellRing}
            right={<FreshnessTag kind="live" now={api.now} />}
            title="Alertas y actividad reciente"
          />
          <FlatList
            contentContainerStyle={styles.listContent}
            data={alerts}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <PanelState
                compact
                message="No hay alertas activas."
                title="Todo en orden"
                visual="badge"
              />
            }
            renderItem={({ item }) => (
              <RecordCard
                accessibilityLabel={`${item.title}. ${item.detail}`}
                asset={
                  <View
                    style={[styles.alertIconLarge, { backgroundColor: status[item.tone].soft }]}
                  >
                    <Clay3DIcon
                      kind={ALERT_VISUAL[item.kind]}
                      palette={status[item.tone]}
                      size={36}
                    />
                  </View>
                }
                highlight={item.tone === 'intervention' ? status.intervention : undefined}
                minHeight={64}
                onPress={() => openAlert(navigate, item)}
                subtitle={item.detail}
                title={item.title}
              />
            )}
            style={styles.list}
          />
          <Text style={styles.note}>
            Criterios provisionales: solicitudes acumuladas = 3 o más en 10 días; evaluación
            demorada = más de {STALE_REVIEW_DAYS} días en revisión; carga alta = 3 o más en espera.
          </Text>
        </Card>
      </FadeIn>
    </View>
  );
}

/**
 * Inicio del administrador: fotografía general de la academia. Tarjeta destacada + alertas
 * arriba, seis indicadores navegables en el centro y, abajo, estado de estudiantes y docentes
 * con accesos directos. Ninguna tarjeta tiene scroll interno: las vistas previas muestran las
 * filas que caben enteras y «Ver todas» abre el listado completo.
 */
export function AdminHome(props: AdminScreenProps) {
  if (props.params.homeView === 'alerts') return <AlertsView {...props} />;
  return <Overview navigate={props.navigate} />;
}

function Overview({ navigate }: { navigate: AdminNavigate }) {
  const api = useAdminPortal();
  const [width, setWidth] = useState(0);
  const isCompact = width > 0 && width < COMPACT_WIDTH;
  const figures = homeFigures(api);
  const alerts = adminAlerts(api);

  const count = (match: (s: AdminPortalApi['students'][number]) => boolean) =>
    api.students.filter(match).length;
  const online = (s: AdminPortalApi['students'][number]) => s.connection === 'ONLINE';
  const studentSegments = [
    {
      key: 'LEARNING',
      label: 'Aprendiendo',
      value: count((s) => online(s) && s.status === 'LEARNING'),
    },
    {
      key: 'PRACTICING',
      label: 'Practicando',
      value: count((s) => online(s) && s.status === 'PRACTICING'),
    },
    {
      key: 'AI_ASSISTANCE',
      label: 'Con IA',
      value: count((s) => online(s) && s.status === 'AI_ASSISTANCE'),
    },
    { key: 'HELP', label: 'Requieren ayuda', value: count((s) => NEEDS_ATTENTION.has(s.status)) },
    { key: 'IDLE', label: 'Inactivos', value: count((s) => online(s) && s.status === 'IDLE') },
    {
      key: 'OFFLINE',
      label: 'Sin conexión',
      value: count((s) => !online(s) && !NEEDS_ATTENTION.has(s.status)),
    },
  ];
  const segmentColor = (key: string) => {
    if (key === 'HELP') return status.intervention;
    if (key === 'OFFLINE')
      return { base: colors.trackFill, ink: colors.border, soft: colors.track };
    return status[statusMeta[key as (typeof STATUS_ORDER)[number]].color];
  };
  const studentTarget = (key: string) =>
    key === 'HELP'
      ? { studentsFilter: 'attention' as const }
      : key === 'OFFLINE'
        ? { studentsFilter: 'offline' as const }
        : { studentsFilter: 'online' as const };

  const kpis = [
    {
      caption: `${figures.online} en línea`,
      kind: 'student' as const,
      label: 'Estudiantes',
      onPress: () => navigate('students'),
      palette: categories.orange,
      value: figures.total,
    },
    {
      caption: 'Ahora',
      kind: 'monitor' as const,
      label: 'En línea',
      onPress: () => navigate('students', { studentsFilter: 'online' }),
      palette: categories.green,
      value: figures.online,
    },
    {
      caption: 'En el equipo',
      kind: 'teacher' as const,
      label: 'Docentes',
      onPress: () => navigate('teachers'),
      palette: categories.red,
      value: api.teachers.length,
    },
    {
      caption: 'Disponibles',
      kind: 'headset' as const,
      label: 'Activos',
      onPress: () => navigate('teachers', { teachersFilter: 'active' }),
      palette: status.attention,
      value: figures.activeTeachers,
    },
    {
      caption: `${figures.intervention} por la IA`,
      kind: 'flame' as const,
      label: 'En espera',
      onPress: () => navigate('attention', { attentionsView: 'pending' }),
      palette: categories.red,
      value: figures.pending,
    },
    {
      caption: 'Evaluaciones',
      kind: 'clipboard' as const,
      label: 'Por revisar',
      onPress: () => navigate('evaluations', { evaluationsFilter: 'REVIEW_REQUESTED' }),
      palette: BRAND,
      value: figures.review,
    },
  ];

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.screen}>
      <View style={[styles.row, styles.rowTop]}>
        <FadeIn style={styles.heroColumn}>
          <AdminHero
            api={api}
            figures={figures}
            isCompact={isCompact}
            onOpen={() => navigate('attention', { attentionsView: 'pending' })}
          />
        </FadeIn>
        <FadeIn delay={STAGGER} style={styles.sideColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'flame', palette: categories.red }}
              icon={BellRing}
              right={<CountChip palette={categories.red} value={alerts.length} />}
              title="Alertas"
            />
            {alerts.length === 0 ? (
              <PanelState
                compact
                message="No hay alertas activas."
                title="Todo en orden"
                visual="badge"
              />
            ) : (
              <Measured>
                {(height) => {
                  const shown = fitRows(height);
                  return (
                    <View style={styles.preview}>
                      <View style={styles.previewRows}>
                        {alerts.slice(0, shown).map((alert) => (
                          <AlertRow
                            key={alert.id}
                            alert={alert}
                            onPress={() => openAlert(navigate, alert)}
                          />
                        ))}
                      </View>
                      <PreviewFooter
                        caption={`Mostrando ${Math.min(shown, alerts.length)} de ${alerts.length}`}
                        label="Ver todas"
                        onPress={() => navigate('home', { homeView: 'alerts' })}
                      />
                    </View>
                  );
                }}
              </Measured>
            )}
          </Card>
        </FadeIn>
      </View>

      <View style={styles.row}>
        {kpis.map((kpi, index) => (
          <FadeIn key={kpi.label} delay={STAGGER * (2 + index * 0.5)} style={styles.fill}>
            <KpiTile
              caption={kpi.caption}
              kind={kpi.kind}
              label={kpi.label}
              onPress={kpi.onPress}
              palette={kpi.palette}
              value={kpi.value}
            />
          </FadeIn>
        ))}
      </View>

      <View style={[styles.row, styles.rowBottom]}>
        <FadeIn delay={STAGGER * 5} style={styles.stateColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'student', palette: categories.orange }}
              icon={UsersRound}
              right={<FreshnessTag kind="live" now={api.now} />}
              title="Estudiantes ahora"
            />
            <StackedBar
              segments={studentSegments.map((item) => ({
                color: segmentColor(item.key).base,
                ink: segmentColor(item.key).ink,
                value: item.value,
              }))}
            />
            <View style={styles.legend}>
              {studentSegments.map((item) => (
                <LegendItem
                  key={item.key}
                  color={segmentColor(item.key).base}
                  label={item.label}
                  onPress={() => navigate('students', studentTarget(item.key))}
                  value={item.value}
                />
              ))}
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={STAGGER * 5.5} style={styles.teamColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'teacher', palette: categories.red }}
              icon={UsersRound}
              title="Equipo docente"
            />
            <View style={styles.team}>
              {PRESENCE_ORDER.map((presence) => {
                const meta = presenceMeta[presence];
                const value = api.teachers.filter(
                  (teacher) => teacher.presence === presence,
                ).length;
                return (
                  <Pressable
                    key={presence}
                    accessibilityLabel={`${meta.label}: ${value} docentes`}
                    accessibilityRole="button"
                    onPress={() => navigate('teachers', { teachersFilter: presence })}
                    style={styles.teamCell}
                  >
                    {({ pressed }) => (
                      <Raised3D
                        depth={3}
                        faceStyle={styles.teamItem}
                        palette={status[meta.color]}
                        pressed={pressed}
                        radius={radius.chip}
                        variant="soft"
                      >
                        <View style={styles.teamTop}>
                          <meta.icon color={status[meta.color].ink} size={15} strokeWidth={2.4} />
                          <Text style={styles.teamValue}>{value}</Text>
                        </View>
                        <Text
                          numberOfLines={1}
                          style={[styles.teamLabel, { color: status[meta.color].ink }]}
                        >
                          {meta.short}
                        </Text>
                      </Raised3D>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </FadeIn>

        <FadeIn delay={STAGGER * 6} style={styles.sideColumn}>
          <Card style={styles.card}>
            <CardHeader
              clay={{ kind: 'board', palette: BRAND }}
              icon={ArrowRight}
              title="Accesos directos"
            />
            <View style={styles.shortcuts}>
              {SHORTCUTS.map((item) => (
                <Pressable
                  key={item.section}
                  accessibilityLabel={`Abrir ${item.label}`}
                  accessibilityRole="button"
                  onPress={() => navigate(item.section)}
                  style={styles.shortcutCell}
                >
                  {({ pressed }) => (
                    <Raised3D
                      depth={3}
                      faceStyle={styles.shortcut}
                      palette={item.palette}
                      pressed={pressed}
                      radius={radius.chip}
                      variant="soft"
                    >
                      <Clay3DIcon
                        kind={item.kind}
                        palette={item.palette}
                        shadow={false}
                        size={28}
                      />
                      <Text
                        numberOfLines={1}
                        style={[styles.shortcutLabel, { color: item.palette.ink }]}
                      >
                        {item.label}
                      </Text>
                    </Raised3D>
                  )}
                </Pressable>
              ))}
            </View>
          </Card>
        </FadeIn>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.md, padding: spacing.lg },
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  row: { flexDirection: 'row', gap: spacing.md },
  rowTop: { flex: 1.2, minHeight: 0 },
  rowBottom: { flex: 1, minHeight: 0 },
  heroColumn: { flex: 1.6, minWidth: 0 },
  sideColumn: { flex: 1, minWidth: 0 },
  stateColumn: { flex: 1.35, minWidth: 0 },
  teamColumn: { flex: 0.8, minWidth: 0 },
  card: { flex: 1, gap: 10, padding: 18 },
  caption: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 12 },
  link: { color: brand.blueDeep, fontFamily: fontFamily.semibold, fontSize: 13 },
  note: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 11.5 },
  // Hero
  hero: {
    borderRadius: radius.card,
    flex: 1,
    justifyContent: 'space-between',
    overflow: 'hidden',
    padding: spacing.lg,
    ...shadows.card,
  },
  glow: {
    backgroundColor: brand.onBlueSubtle,
    borderRadius: radius.pill,
    height: 300,
    position: 'absolute',
    right: -40,
    top: -90,
    width: 300,
  },
  heroObject: { position: 'absolute', right: 40, top: 46 },
  heroObjectCompact: { right: 28, top: 56 },
  symbol: {
    bottom: -40,
    color: brand.onBlue,
    fontFamily: fontFamily.bold,
    fontSize: 180,
    left: '40%',
    opacity: 0.06,
    position: 'absolute',
  },
  heroTop: { gap: 2 },
  eyebrowRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  eyebrow: { alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 6 },
  eyebrowText: {
    color: brand.onBlueMuted,
    flexShrink: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  demo: {
    alignItems: 'center',
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  demoText: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 11 },
  greeting: { color: brand.onBlueMuted, fontFamily: fontFamily.medium, fontSize: 17, marginTop: 4 },
  heroTitle: {
    color: brand.onBlue,
    fontFamily: fontFamily.regular,
    fontSize: 40,
    letterSpacing: -1,
    lineHeight: 48,
    maxWidth: '62%',
  },
  heroTitleCompact: { fontSize: 32, lineHeight: 40 },
  heroSubtitle: {
    color: brand.onBlueMuted,
    fontFamily: fontFamily.medium,
    fontSize: 14,
    maxWidth: '62%',
  },
  heroBottom: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  chips: {
    backgroundColor: brand.onBlueSubtle,
    borderColor: brand.onBlueBorder,
    borderRadius: radius.chip,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 1,
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chip: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  chipIcon: {
    alignItems: 'center',
    backgroundColor: brand.onBlue,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  chipLabel: { color: brand.onBlueMuted, fontFamily: fontFamily.regular, fontSize: 11 },
  chipValue: { color: brand.onBlue, fontFamily: fontFamily.semibold, fontSize: 13 },
  heroAction: { alignItems: 'center', height: 60, justifyContent: 'center', width: 60 },
  // Alertas
  preview: { flex: 1, gap: ROW_GAP, justifyContent: 'space-between' },
  previewRows: { gap: ROW_GAP },
  alertRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    height: ALERT_FACE,
    paddingHorizontal: 8,
  },
  alertIcon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  alertIconLarge: {
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  alertText: { flex: 1, minWidth: 0 },
  alertTitle: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13.5 },
  footer: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginTop: 'auto' },
  footerButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    height: 40,
    paddingHorizontal: 14,
  },
  // Estado
  stack: { borderRadius: 10, flexDirection: 'row', gap: 3, height: 26 },
  stackEdge: { borderRadius: 8, height: 26, paddingBottom: 4 },
  stackFace: { borderRadius: 8, flex: 1, overflow: 'hidden' },
  stackShine: { backgroundColor: colors.surface, height: 7, opacity: 0.3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, rowGap: 6 },
  legendItem: {
    alignItems: 'center',
    backgroundColor: colors.track,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    height: 30,
    paddingHorizontal: 10,
  },
  legendDot: { borderRadius: 3, height: 9, width: 9 },
  legendLabel: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  legendValue: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 13 },
  team: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  teamCell: { flexBasis: '45%', flexGrow: 1 },
  teamItem: { gap: 2, height: 58, justifyContent: 'center', paddingHorizontal: 12 },
  teamTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  teamLabel: { fontFamily: fontFamily.semibold, fontSize: 12.5 },
  teamValue: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 16 },
  // Accesos
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  shortcutCell: { flexBasis: '30%', flexGrow: 1 },
  shortcut: {
    alignItems: 'center',
    gap: 2,
    height: 58,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  shortcutLabel: { fontFamily: fontFamily.bold, fontSize: 11.5 },
  // Listado de alertas
  listCard: { flexShrink: 1, gap: 12, padding: spacing.md },
  list: { flexGrow: 0 },
  listContent: { gap: RECORD_GAP },
});
