import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Raised3D } from '@/components/Raised3D';
import { colors, fontFamily, spacing } from '@/theme';

/**
 * «Volver» a la pantalla de origen (mismo botón 3D blanco del detalle de curso). `label` es el
 * texto completo («Volver al expediente»); sin él, «Volver».
 */
export function BackBar({ label, onBack }: { label?: string; onBack?: () => void }) {
  if (!onBack) return null;
  return (
    <Pressable
      accessibilityLabel={label ?? 'Volver'}
      accessibilityRole="button"
      onPress={onBack}
      style={styles.wrap}
    >
      {({ pressed }) => (
        <Raised3D depth={3} faceStyle={styles.face} pressed={pressed} variant="white">
          <ArrowLeft color={colors.text} size={18} strokeWidth={2.4} />
          <Text style={styles.text}>{label ?? 'Volver'}</Text>
        </Raised3D>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  face: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    height: 44,
    paddingHorizontal: 16,
  },
  text: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 14 },
});
