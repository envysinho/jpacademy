import { RotateCcw } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Clay3DIcon, type Clay3DKind } from '@/components/Clay3DIcon';
import { SoftScene } from '@/components/SoftScene';
import { brand, categories, colors, fontFamily, radius, spacing } from '@/theme';

import { ActionButton } from './ActionButton';

const BRAND_PALETTE = { base: brand.blue, ink: brand.blueDeep, soft: brand.blueSoft };

/**
 * Estados de carga, vacío y error. Es el único sitio del portal docente donde se usan la
 * escena y los iconos 3D «arcilla» (ESTILO_VISUAL §10): el contenido operativo es sobrio.
 */
export function PanelState({
  action,
  compact = false,
  kind = 'empty',
  message,
  title,
  visual = 'clipboard',
}: {
  action?: { label: string; onPress: () => void };
  compact?: boolean;
  kind?: 'empty' | 'error' | 'loading';
  message?: string;
  title: string;
  visual?: Clay3DKind;
}) {
  if (kind === 'loading') {
    return (
      <View accessibilityLabel={title} accessibilityRole="progressbar" style={styles.loading}>
        <ActivityIndicator color={brand.blue} size="large" />
        <Text style={styles.message}>{title}</Text>
      </View>
    );
  }

  const palette = kind === 'error' ? categories.red : BRAND_PALETTE;
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={[styles.tile, compact && styles.tileCompact, { backgroundColor: palette.soft }]}>
        <SoftScene base={palette.base} />
        <Clay3DIcon kind={visual} palette={palette} size={compact ? 44 : 64} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {action && (
        <ActionButton
          icon={kind === 'error' ? RotateCcw : undefined}
          label={action.label}
          onPress={action.onPress}
          style={styles.action}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', flex: 1, gap: spacing.md, justifyContent: 'center' },
  wrap: {
    alignItems: 'center',
    flexGrow: 1,
    gap: spacing.sm,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  wrapCompact: { padding: spacing.md },
  tile: {
    alignItems: 'center',
    borderRadius: radius.card,
    height: 104,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    overflow: 'hidden',
    width: 104,
  },
  tileCompact: { height: 72, width: 72 },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16, textAlign: 'center' },
  message: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    maxWidth: 360,
    textAlign: 'center',
  },
  action: { marginTop: spacing.sm },
});
