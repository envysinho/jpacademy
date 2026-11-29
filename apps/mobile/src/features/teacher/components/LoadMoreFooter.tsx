import { ChevronDown, RotateCcw } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { brand, colors, fontFamily, spacing } from '@/theme';

import type { PagedList } from '../ui/usePagedList';

import { ActionButton } from './ActionButton';

/**
 * Pie de un listado incremental: «Mostrando X de N», botón «Cargar más» (sin paginación
 * numérica), estado de carga, error recuperable y fin de resultados.
 */
export function LoadMoreFooter({
  list,
  noun,
  quiet = false,
}: {
  list: Pick<PagedList<unknown>, 'error' | 'hasMore' | 'loadMore' | 'loading' | 'shown' | 'total'>;
  /** Plural del registro: «estudiantes», «evaluaciones»… */
  noun: string;
  /**
   * Sin pie permanente: al agotar los resultados no se muestra nada (Atenciones y Evaluaciones,
   * revisión 3). El conteo solo aparece mientras quedan registros por cargar.
   */
  quiet?: boolean;
}) {
  if (list.total === 0) return null;
  if (quiet && !list.hasMore && !list.loading && !list.error) return null;
  return (
    <View accessibilityLiveRegion="polite" style={styles.footer}>
      <Text style={styles.count}>
        Mostrando {list.shown} de {list.total} {noun}
      </Text>
      {list.error ? (
        <View style={styles.row}>
          <Text style={styles.error}>No se pudo cargar el siguiente bloque.</Text>
          <ActionButton icon={RotateCcw} label="Reintentar" onPress={() => void list.loadMore()} />
        </View>
      ) : list.loading ? (
        <View style={styles.row}>
          <ActivityIndicator color={brand.blue} />
          <Text style={styles.muted}>Cargando…</Text>
        </View>
      ) : list.hasMore ? (
        <ActionButton
          accessibilityHint={`Agrega los siguientes ${noun} sin quitar los anteriores`}
          icon={ChevronDown}
          label="Cargar más"
          onPress={() => void list.loadMore()}
        />
      ) : (
        <Text style={styles.muted}>Fin de resultados</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.sm, paddingTop: 12 },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  count: { color: colors.textMuted, fontFamily: fontFamily.semibold, fontSize: 13 },
  muted: { color: colors.textMuted, fontFamily: fontFamily.regular, fontSize: 13 },
  error: { color: colors.danger, fontFamily: fontFamily.medium, fontSize: 13 },
});
