/**
 * Demo route opened by Expo Router whenever a ChottuLink resolves
 * (see the onDeepLinkResolved listener in src/app/_layout.tsx).
 * In a real app you would route to the screen matching the destination URL.
 */
import { Button, Card, JsonBlock } from '@/components/ui';
import { Spacing, useTheme } from '@/constants/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function LinkScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{
    url: string;
    shortLink: string;
    isDeferred: string;
    resolvedAt: string;
  }>();

  const rows = [
    { label: 'Destination URL', value: params.url },
    { label: 'Short link', value: params.shortLink },
    { label: 'Deferred (opened after install)', value: params.isDeferred === 'true' ? 'Yes' : 'No' },
    { label: 'Resolved at', value: params.resolvedAt },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Card title="Deep link resolved" description="Opened with router.push('/link') from the ChottuLinkDeepLinkResolved event.">
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={[styles.label, { color: theme.muted }]}>{row.label}</Text>
            <Text selectable style={[styles.value, { color: theme.text }]}>
              {row.value || '—'}
            </Text>
          </View>
        ))}
      </Card>

      <Card title="Route params">
        <JsonBlock value={params} />
      </Card>

      <Button title="Done" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  row: {
    gap: 2,
  },
  label: {
    fontSize: 13,
  },
  value: {
    fontSize: 15,
    fontWeight: '500',
  },
});
