import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

function buttonPalette(colors: Palette, variant: ButtonVariant) {
  switch (variant) {
    case 'primary':
      return { backgroundColor: colors.accentFill, color: colors.onAccent };
    case 'secondary':
      return { backgroundColor: colors.surfaceAlt, color: colors.text };
    default:
      return { backgroundColor: 'transparent', color: colors.accent };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const palette = buttonPalette(colors, variant);
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.backgroundColor },
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={palette.color} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={palette.color} /> : null}
          <Text style={[styles.buttonLabel, { color: palette.color }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  style,
  ...inputProps
}: TextInputProps & { label?: string }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.field}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[styles.input, style]}
        {...inputProps}
      />
    </View>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active ? styles.segmentActive : null]}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.segmentLabel, active ? styles.segmentLabelActive : null]}>
              {option.label}
            </Text>
            {typeof option.count === 'number' ? (
              <View style={[styles.count, active ? styles.countActive : null]}>
                <Text style={[styles.countLabel, active ? styles.countLabelActive : null]}>
                  {option.count}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

type NoticeTone = 'info' | 'warning' | 'error';

function noticePalette(colors: Palette, tone: NoticeTone) {
  if (tone === 'warning') {
    return {
      backgroundColor: colors.accentSoft,
      color: colors.accent,
      icon: 'information-circle' as IconName,
    };
  }
  if (tone === 'error') {
    return {
      backgroundColor: colors.dangerSoft,
      color: colors.danger,
      icon: 'alert-circle' as IconName,
    };
  }
  return {
    backgroundColor: colors.surfaceAlt,
    color: colors.textMuted,
    icon: 'information-circle-outline' as IconName,
  };
}

export function Notice({
  title,
  message,
  tone = 'info',
}: {
  title: string;
  message: string;
  tone?: NoticeTone;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const palette = noticePalette(colors, tone);

  return (
    <View style={[styles.notice, { backgroundColor: palette.backgroundColor }]}>
      <Ionicons name={palette.icon} size={18} color={palette.color} style={styles.noticeIcon} />
      <View style={styles.noticeBody}>
        <Text style={[styles.noticeTitle, { color: palette.color }]}>{title}</Text>
        <Text style={[styles.noticeMessage, { color: palette.color }]}>{message}</Text>
      </View>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.empty}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name={icon} size={26} color={colors.accent} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.loadingLabel}>{label}</Text>
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const styles = useStyles(makeStyles);

  return <View style={styles.card}>{children}</View>;
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: 14,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.md,
      minHeight: 48,
    },
    buttonLabel: {
      fontSize: 15,
      fontWeight: '600',
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.5,
    },
    field: {
      gap: spacing.xs,
    },
    fieldLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.text,
      minHeight: 48,
    },
    segmented: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceAlt,
      borderRadius: radius.pill,
      padding: spacing.xs,
      gap: spacing.xs,
    },
    segment: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: 10,
      paddingHorizontal: spacing.sm,
      borderRadius: radius.pill,
    },
    segmentActive: {
      backgroundColor: colors.surface,
    },
    segmentLabel: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: '600',
      color: colors.textMuted,
    },
    segmentLabelActive: {
      color: colors.text,
    },
    count: {
      minWidth: 20,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: radius.pill,
      backgroundColor: colors.border,
      alignItems: 'center',
    },
    countActive: {
      backgroundColor: colors.accentSoft,
    },
    countLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.background,
    },
    countLabelActive: {
      color: colors.accent,
    },
    notice: {
      flexDirection: 'row',
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
    },
    noticeIcon: {
      marginTop: 1,
    },
    noticeBody: {
      flex: 1,
      gap: 2,
    },
    noticeTitle: {
      fontSize: 13,
      fontWeight: '700',
    },
    noticeMessage: {
      fontSize: 12,
      lineHeight: 17,
    },
    empty: {
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.xxl,
      paddingHorizontal: spacing.xl,
    },
    emptyIconWrap: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    emptyMessage: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.md,
      paddingVertical: spacing.xxl,
    },
    loadingLabel: {
      fontSize: 13,
      color: colors.textMuted,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
  });
