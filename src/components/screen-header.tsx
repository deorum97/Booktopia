import { StyleSheet, Text, View } from 'react-native';

import { fonts, type Palette } from '@/constants/theme';
import { useStyles } from '@/context/theme';

export function ScreenHeader({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
}) {
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      gap: 2,
    },
    kicker: {
      fontSize: 11,
      letterSpacing: 1.4,
      fontWeight: '700',
      color: colors.accent,
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 30,
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
