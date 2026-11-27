import { StyleSheet, Text, View } from 'react-native';

import { brand, fontFamily, radius, status, type StatusColor } from '@/theme';

/**
 * Avatar con iniciales (sin fotos hasta tener datos reales). Neutro de marca por defecto;
 * con `tone`, toma el color del estado académico.
 */
export function StudentAvatar({
  initials,
  size = 40,
  tone,
}: {
  initials: string;
  size?: number;
  tone?: StatusColor;
}) {
  const palette = tone ? status[tone] : undefined;
  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor: palette?.soft ?? brand.blueSoft,
          borderColor: palette?.base ?? 'transparent',
          height: size,
          width: size,
        },
        tone && styles.ring,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: palette?.ink ?? brand.blueDeep, fontSize: Math.round(size * 0.36) },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', borderRadius: radius.pill, justifyContent: 'center' },
  ring: { borderWidth: 2 },
  text: { fontFamily: fontFamily.bold, includeFontPadding: false },
});
