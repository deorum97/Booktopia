import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';

export function AuthShell({
  title,
  subtitle,
  withMark = false,
  footerText,
  footerLinkLabel,
  footerHref,
  children,
}: {
  title: string;
  subtitle: string;
  withMark?: boolean;
  footerText: string;
  footerLinkLabel: string;
  footerHref: Href;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.header, withMark ? styles.headerCentered : null]}>
            {withMark ? (
              <View style={styles.mark}>
                <Ionicons name="book" size={26} color={colors.accent} />
              </View>
            ) : null}
            <Text style={[styles.title, withMark ? styles.titleLarge : null]}>{title}</Text>
            <Text style={[styles.subtitle, withMark ? styles.subtitleCentered : null]}>
              {subtitle}
            </Text>
          </View>

          {children}

          <View style={styles.footer}>
            <Text style={styles.footerText}>{footerText}</Text>
            <Link href={footerHref} asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}>{footerLinkLabel}</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      gap: spacing.lg,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.xxl,
      maxWidth: 520,
      width: '100%',
      alignSelf: 'center',
    },
    header: {
      gap: spacing.sm,
    },
    headerCentered: {
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    mark: {
      width: 64,
      height: 64,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 30,
      color: colors.text,
    },
    titleLarge: {
      fontSize: 38,
    },
    subtitle: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    subtitleCentered: {
      textAlign: 'center',
      maxWidth: 320,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.sm,
    },
    footerText: {
      fontSize: 13,
      color: colors.textMuted,
    },
    footerLink: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
  });
