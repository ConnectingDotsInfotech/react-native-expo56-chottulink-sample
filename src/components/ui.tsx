/**
 * Small set of UI primitives shared by the demo screens.
 */
import { MonoFont, Radius, Spacing, useTheme } from '@/constants/theme';
import type { ReactNode, Ref } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Space reserved for the native bottom tab bar, which overlays content. */
const TAB_BAR_INSET = Platform.select({ ios: 50, android: 80 }) ?? 0;

/**
 * Returns content padding that clears the status bar and the tab bar.
 *
 * @returns { { paddingTop: number; paddingBottom: number } } Padding for scroll content.
 * ----------------------------------------------------------------
 */
export function useTabScreenPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: insets.top + Spacing.lg,
    paddingBottom: insets.bottom + TAB_BAR_INSET + Spacing.lg,
  };
}

/**
 * Title and subtitle shown at the top of each tab.
 *
 * @param { object } props - title, optional subtitle and right-side accessory.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function ScreenHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {right}
      </View>
      {subtitle ? <Text style={[styles.subtitle, { color: theme.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

/**
 * Scrollable tab screen with a header. Clears the status and tab bars.
 *
 * @param { object } props - title, subtitle and screen content.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function TabScreen({
  title,
  subtitle,
  scrollRef,
  children,
}: {
  title: string;
  subtitle?: string;
  scrollRef?: Ref<ScrollView>;
  children: ReactNode;
}) {
  const theme = useTheme();
  const padding = useTabScreenPadding();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, padding]}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ScreenHeader title={title} subtitle={subtitle} />
      {children}
    </ScrollView>
  );
}

/**
 * Card grouping related content, with an optional title and description.
 *
 * @param { object } props - title, description and card content.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function Card({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {title ? <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text> : null}
      {description ? (
        <Text style={[styles.cardDescription, { color: theme.muted }]}>{description}</Text>
      ) : null}
      {children}
    </View>
  );
}

/**
 * Labelled text input with an optional required marker and error message.
 *
 * @param { object } props - Field label, value, change handler and input options.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  required,
  error,
  multiline,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.muted }]}>
        {label}
        {required ? <Text style={{ color: theme.error }}> *</Text> : null}
      </Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          {
            color: theme.text,
            backgroundColor: theme.background,
            borderColor: error ? theme.error : theme.border,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        autoCapitalize="none"
        autoCorrect={false}
        multiline={multiline}
        keyboardType={keyboardType}
      />
      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}
    </View>
  );
}

/**
 * Primary or secondary button with a loading state.
 *
 * @param { object } props - title, press handler, variant and loading flag.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const isPrimary = variant === 'primary';
  const color = isPrimary ? theme.onPrimary : theme.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isPrimary
          ? { backgroundColor: theme.primary }
          : { borderColor: theme.primary, borderWidth: StyleSheet.hairlineWidth * 2 },
        (pressed || disabled) && styles.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.buttonText, { color }]}>{title}</Text>
      )}
    </Pressable>
  );
}

/**
 * Segmented control for picking one of a few options.
 *
 * @param { object } props - options, selected value and change handler.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
      <View style={[styles.segmented, { backgroundColor: theme.background, borderColor: theme.border }]}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              style={[styles.segment, selected && { backgroundColor: theme.primary }]}>
              <Text style={[styles.segmentText, { color: selected ? theme.onPrimary : theme.text }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Pretty-printed, selectable JSON block.
 *
 * @param { object } props - The value to print.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function JsonBlock({ value }: { value: unknown }) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      style={[styles.json, { backgroundColor: theme.code, borderColor: theme.border }]}
      contentContainerStyle={styles.jsonContent}>
      <Text selectable style={[styles.jsonText, { color: theme.text }]}>
        {JSON.stringify(value, null, 2) ?? 'undefined'}
      </Text>
    </ScrollView>
  );
}

/**
 * Small colored pill, used for log levels.
 *
 * @param { object } props - Text and color.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
export function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: -Spacing.sm,
  },
  field: {
    gap: Spacing.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.select({ ios: Spacing.md, default: Spacing.sm }),
    fontSize: 15,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
    fontFamily: MonoFont,
    fontSize: 13,
  },
  error: {
    fontSize: 12,
  },
  button: {
    height: 46,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    padding: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm - 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  json: {
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  jsonContent: {
    padding: Spacing.md,
  },
  jsonText: {
    fontFamily: MonoFont,
    fontSize: 12,
    lineHeight: 18,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
