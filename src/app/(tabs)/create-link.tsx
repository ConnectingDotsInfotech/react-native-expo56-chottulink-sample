import { Button, Card, Field, Segmented, TabScreen } from '@/components/ui';
import { CHOTTULINK_DOMAIN } from '@/constants/chottulink';
import { Radius, Spacing, useTheme } from '@/constants/theme';
import { createDynamicLink, type DynamicLinkInput } from '@/services/chottulink';
import * as Clipboard from 'expo-clipboard';
import { useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

type TextKey = Exclude<keyof DynamicLinkInput, 'iosBehaviour' | 'androidBehaviour'>;
type FieldConfig = { key: TextKey; label: string; placeholder: string; required?: boolean };

/** 0 = not sent (SDK default), 1 = open in browser, 2 = open in app. */
type Behaviour = 0 | 1 | 2;

const BEHAVIOUR_OPTIONS: { label: string; value: Behaviour }[] = [
  { label: 'Default', value: 0 },
  { label: 'Browser', value: 1 },
  { label: 'App', value: 2 },
];

const SECTIONS: { title: string; description?: string; fields: FieldConfig[] }[] = [
  {
    title: 'Link',
    fields: [
      { key: 'destinationURL', label: 'Destination URL', placeholder: 'https://example.com/product/42', required: true },
      { key: 'domain', label: 'Domain', placeholder: 'yourapp.chottu.link', required: true },
      { key: 'linkName', label: 'Link name', placeholder: 'Spring promo' },
      { key: 'selectedPath', label: 'Custom path', placeholder: 'spring-sale' },
    ],
  },
  {
    title: 'Social preview',
    description: 'Shown when the link is shared on social apps and messengers.',
    fields: [
      { key: 'socialTitle', label: 'Title', placeholder: 'Spring Sale — 30% off' },
      { key: 'socialDescription', label: 'Description', placeholder: 'Limited time offer' },
      { key: 'socialImageUrl', label: 'Image URL', placeholder: 'https://example.com/og.png' },
    ],
  },
  {
    title: 'UTM parameters',
    fields: [
      { key: 'utmSource', label: 'Source', placeholder: 'newsletter' },
      { key: 'utmMedium', label: 'Medium', placeholder: 'email' },
      { key: 'utmCampaign', label: 'Campaign', placeholder: 'spring_sale' },
      { key: 'utmContent', label: 'Content', placeholder: 'hero_button' },
      { key: 'utmTerm', label: 'Term', placeholder: 'shoes' },
    ],
  },
];

export default function CreateLinkScreen() {
  const theme = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [values, setValues] = useState<Partial<Record<TextKey, string>>>({ domain: CHOTTULINK_DOMAIN });
  const [iosBehaviour, setIosBehaviour] = useState<Behaviour>(0);
  const [androidBehaviour, setAndroidBehaviour] = useState<Behaviour>(0);
  const [errors, setErrors] = useState<Partial<Record<TextKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [shortURL, setShortURL] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  /**
   * Updates one text field and clears its validation error.
   *
   * @param { TextKey } key - Field key.
   * @param { string } value - New value.
   * @returns {void}
   * ----------------------------------------------------------------
   */
  const setValue = (key: TextKey, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  /**
   * Validates required fields, builds the payload (empty fields omitted) and creates the link.
   *
   * @returns { Promise<void> }
   * ----------------------------------------------------------------
   */
  const submit = async () => {
    const required = SECTIONS.flatMap((section) => section.fields).filter((field) => field.required);
    const missing = Object.fromEntries(
      required.filter((field) => !values[field.key]?.trim()).map((field) => [field.key, `${field.label} is required`]),
    );
    setErrors(missing);
    if (Object.keys(missing).length > 0) {
      return;
    }

    const payload = Object.fromEntries(
      Object.entries(values)
        .map(([key, value]) => [key, value?.trim()])
        .filter(([, value]) => value),
    ) as DynamicLinkInput;
    if (iosBehaviour) payload.iosBehaviour = iosBehaviour;
    if (androidBehaviour) payload.androidBehaviour = androidBehaviour;

    setLoading(true);
    setShortURL(null);
    setFailure(null);
    setCopied(false);
    try {
      const result = await createDynamicLink(payload);
      setShortURL(result.shortURL);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Copies the created short link to the clipboard.
   *
   * @returns { Promise<void> }
   * ----------------------------------------------------------------
   */
  const copy = async () => {
    if (shortURL) {
      await Clipboard.setStringAsync(shortURL);
      setCopied(true);
    }
  };

  return (
    <TabScreen
      title="Create Link"
      subtitle="Create a dynamic link with createDynamicLink(). Only fields marked * are required."
      scrollRef={scrollRef}>
      {SECTIONS.map((section) => (
        <Card key={section.title} title={section.title} description={section.description}>
          {section.fields.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              placeholder={field.placeholder}
              required={field.required}
              value={values[field.key] ?? ''}
              onChangeText={(value) => setValue(field.key, value)}
              error={errors[field.key]}
              keyboardType={field.key.toLowerCase().includes('url') ? 'url' : 'default'}
            />
          ))}
        </Card>
      ))}

      <Card title="Behaviour" description="Where the link opens when the app is installed.">
        <Segmented label="iOS" options={BEHAVIOUR_OPTIONS} value={iosBehaviour} onChange={setIosBehaviour} />
        <Segmented label="Android" options={BEHAVIOUR_OPTIONS} value={androidBehaviour} onChange={setAndroidBehaviour} />
      </Card>

      <Button title="Create link" onPress={submit} loading={loading} />

      {failure ? (
        <Card title="Could not create link">
          <Text style={[styles.message, { color: theme.error }]}>{failure}</Text>
        </Card>
      ) : null}

      {shortURL ? (
        <Card title="Your link">
          <View style={[styles.result, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <Text selectable style={[styles.resultText, { color: theme.primary }]}>
              {shortURL}
            </Text>
          </View>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button title={copied ? 'Copied ✓' : 'Copy'} onPress={copy} />
            </View>
            <View style={styles.flex}>
              <Button title="Share" variant="secondary" onPress={() => Share.share({ message: shortURL })} />
            </View>
          </View>
        </Card>
      ) : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  result: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  resultText: {
    fontSize: 15,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
});
