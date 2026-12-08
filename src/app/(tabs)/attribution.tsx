import { Button, Card, Field, JsonBlock, TabScreen } from '@/components/ui';
import { Spacing, useTheme } from '@/constants/theme';
import {
  flush,
  getAttributionData,
  getIsOptedOut,
  identify,
  logout,
  setOptOut,
  trackConversion,
  trackEvent,
  trackLead,
} from '@/services/chottulink';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Values = Record<string, string>;

type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  /** Must be a JSON object, e.g. {"plan":"pro"}. */
  json?: boolean;
  /** Must be a number greater than 0. */
  positive?: boolean;
};

type Action = {
  label: string;
  variant?: 'primary' | 'secondary';
  run: (values: Values) => Promise<unknown>;
};

/**
 * Returns the trimmed, non-empty values for the given keys.
 *
 * @param { Values } values - Form values.
 * @param { string[] } keys - Keys to include.
 * @returns { Record<string, string> } Object without empty fields.
 * ----------------------------------------------------------------
 */
function pick(values: Values, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((key) => [key, values[key]?.trim()]).filter(([, value]) => value));
}

/**
 * Parses an optional JSON object field (already validated by MethodCard).
 *
 * @param { string | undefined } text - JSON text.
 * @returns { Record<string, unknown> | undefined } Parsed object, or undefined when empty.
 * ----------------------------------------------------------------
 */
function parseJson(text: string | undefined): Record<string, unknown> | undefined {
  return text?.trim() ? JSON.parse(text) : undefined;
}

/**
 * Wraps an optional JSON field as `{ metadata }`, or `{}` when empty, so no
 * undefined key is sent to the native module.
 *
 * @param { string | undefined } text - JSON text.
 * @returns { { metadata?: Record<string, unknown> } } Spreadable object.
 * ----------------------------------------------------------------
 */
function metadataOf(text: string | undefined): { metadata?: Record<string, unknown> } {
  const metadata = parseJson(text);
  return metadata ? { metadata } : {};
}

export default function AttributionScreen() {
  return (
    <TabScreen
      title="Attribution"
      subtitle="Call each attribution method. Results show inline and every call is logged on the Events tab.">
      <MethodCard
        title="getAttributionData()"
        description="Cached install attribution. Returns null if not ready yet or opted out."
        actions={[{ label: 'Get attribution data', run: () => getAttributionData() }]}
      />

      <MethodCard
        title="identify(customer)"
        description="Link this device to a user. Call after login or sign-up."
        fields={[
          { key: 'id', label: 'Customer ID', placeholder: 'user_123', required: true },
          { key: 'name', label: 'Name', placeholder: 'Jane Doe' },
          { key: 'email', label: 'Email', placeholder: 'jane@example.com' },
          { key: 'phone', label: 'Phone', placeholder: '+15551234567' },
          { key: 'emailSha256', label: 'Email SHA-256', placeholder: 'hex hash' },
          { key: 'phoneSha256', label: 'Phone SHA-256', placeholder: 'hex hash' },
        ]}
        actions={[
          {
            label: 'Identify',
            run: (values) =>
              identify({
                id: values.id.trim(),
                ...pick(values, ['name', 'email', 'phone', 'emailSha256', 'phoneSha256']),
              }),
          },
        ]}
      />

      <MethodCard
        title="trackLead(meta?)"
        description='Record a lead or sign-up. Event name defaults to "signup".'
        fields={[
          { key: 'eventName', label: 'Event name', placeholder: 'trial_started' },
          { key: 'metadata', label: 'Metadata (JSON)', placeholder: '{"plan": "pro"}', json: true },
        ]}
        actions={[
          {
            label: 'Track lead',
            run: (values) => {
              const meta = { ...pick(values, ['eventName']), ...metadataOf(values.metadata) };
              return trackLead(Object.keys(meta).length > 0 ? meta : null);
            },
          },
        ]}
      />

      <MethodCard
        title="trackConversion(meta)"
        description='Record revenue. Event name defaults to "purchase"; transactionId deduplicates.'
        fields={[
          { key: 'revenue', label: 'Revenue', placeholder: '49.99', required: true, positive: true },
          { key: 'currency', label: 'Currency (ISO 4217)', placeholder: 'USD' },
          { key: 'eventName', label: 'Event name', placeholder: 'purchase' },
          { key: 'productId', label: 'Product ID', placeholder: 'sku_42' },
          { key: 'transactionId', label: 'Transaction ID', placeholder: 'txn_0001' },
          { key: 'metadata', label: 'Metadata (JSON)', placeholder: '{"coupon": "SPRING"}', json: true },
        ]}
        actions={[
          {
            label: 'Track conversion',
            run: (values) =>
              trackConversion({
                revenue: Number(values.revenue),
                ...pick(values, ['currency', 'eventName', 'productId', 'transactionId']),
                ...metadataOf(values.metadata),
              }),
          },
        ]}
      />

      <MethodCard
        title="trackEvent(name, data?)"
        description="Record any custom event."
        fields={[
          { key: 'name', label: 'Event name', placeholder: 'tutorial_completed', required: true },
          { key: 'data', label: 'Data (JSON)', placeholder: '{"step": 3, "success": true}', json: true },
        ]}
        actions={[
          {
            label: 'Track event',
            run: (values) => trackEvent(values.name.trim(), parseJson(values.data) ?? null),
          },
        ]}
      />

      <MethodCard
        title="Session"
        description="flush() sends queued events now. logout() flushes, then clears the identified user."
        actions={[
          { label: 'Flush', run: () => flush() },
          { label: 'Logout', variant: 'secondary', run: () => logout() },
        ]}
      />

      <MethodCard
        title="Privacy"
        description="While opted out, tracking calls are dropped and attribution returns null."
        actions={[
          { label: 'Opt out', run: () => setOptOut(true) },
          { label: 'Opt in', variant: 'secondary', run: () => setOptOut(false) },
          { label: 'Check status (getIsOptedOut)', variant: 'secondary', run: () => getIsOptedOut() },
        ]}
      />
    </TabScreen>
  );
}

/**
 * Card for one SDK method: input fields, validation, action buttons and the last result.
 *
 * @param { object } props - title, description, fields and actions.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
function MethodCard({
  title,
  description,
  fields = [],
  actions,
}: {
  title: string;
  description: string;
  fields?: FieldDef[];
  actions: Action[];
}) {
  const theme = useTheme();
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Values>({});
  const [running, setRunning] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; label: string; value: unknown } | null>(null);

  /**
   * Returns an error message for a field, or undefined when valid.
   *
   * @param { FieldDef } field - Field definition.
   * @returns { string | undefined } Validation error.
   * ----------------------------------------------------------------
   */
  const validate = (field: FieldDef): string | undefined => {
    const value = values[field.key]?.trim() ?? '';
    if (!value) {
      return field.required ? `${field.label} is required` : undefined;
    }
    if (field.positive && !(Number(value) > 0)) {
      return `${field.label} must be a number greater than 0`;
    }
    if (field.json) {
      try {
        const parsed = JSON.parse(value);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          return 'Must be a JSON object, e.g. {"key": "value"}';
        }
      } catch {
        return 'Invalid JSON';
      }
    }
    return undefined;
  };

  /**
   * Validates the inputs, then runs the action and stores its result.
   *
   * @param { Action } action - The action to run.
   * @returns { Promise<void> }
   * ----------------------------------------------------------------
   */
  const runAction = async (action: Action) => {
    const nextErrors = Object.fromEntries(
      fields.map((field) => [field.key, validate(field)]).filter(([, error]) => error),
    );
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setRunning(action.label);
    try {
      setResult({ ok: true, label: action.label, value: await action.run(values) });
    } catch (error) {
      setResult({ ok: false, label: action.label, value: error instanceof Error ? error.message : String(error) });
    } finally {
      setRunning(null);
    }
  };

  return (
    <Card title={title} description={description}>
      {fields.map((field) => (
        <Field
          key={field.key}
          label={field.label}
          placeholder={field.placeholder}
          required={field.required}
          multiline={field.json}
          keyboardType={field.positive ? 'decimal-pad' : 'default'}
          value={values[field.key] ?? ''}
          error={errors[field.key]}
          onChangeText={(value) => {
            setValues((current) => ({ ...current, [field.key]: value }));
            setErrors((current) => ({ ...current, [field.key]: '' }));
          }}
        />
      ))}

      <View style={styles.actions}>
        {actions.map((action) => (
          <Button
            key={action.label}
            title={action.label}
            variant={action.variant}
            loading={running === action.label}
            disabled={running !== null}
            onPress={() => runAction(action)}
          />
        ))}
      </View>

      {result ? (
        <View style={styles.result}>
          <Text style={[styles.resultLabel, { color: result.ok ? theme.success : theme.error }]}>
            {result.ok ? '✓' : '✕'} {result.label}
          </Text>
          <JsonBlock value={result.value} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.sm,
  },
  result: {
    gap: Spacing.xs,
  },
  resultLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
