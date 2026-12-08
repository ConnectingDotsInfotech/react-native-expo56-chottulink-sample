import { Badge, Card, JsonBlock, ScreenHeader, useTabScreenPadding } from '@/components/ui';
import { CHOTTULINK_DOMAIN } from '@/constants/chottulink';
import { Spacing, useTheme } from '@/constants/theme';
import { clearLogs, type LogEntry, useChottuLinkLogs } from '@/services/chottulink';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

export default function EventsScreen() {
  const theme = useTheme();
  const logs = useChottuLinkLogs();
  const padding = useTabScreenPadding();

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, padding]}
      contentInsetAdjustmentBehavior="never"
      data={logs}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <LogItem entry={item} />}
      ListHeaderComponent={
        <ScreenHeader
          title="Events"
          subtitle="SDK events and method results, newest first."
          right={
            logs.length > 0 ? (
              <Pressable onPress={clearLogs} hitSlop={12}>
                <Text style={[styles.clear, { color: theme.primary }]}>Clear</Text>
              </Pressable>
            ) : null
          }
        />
      }
      ListEmptyComponent={
        <Card title="No events yet">
          <Text style={[styles.empty, { color: theme.muted }]}>
            Open a link on https://{CHOTTULINK_DOMAIN}/… or call a method from the other tabs.
            Resolved and failed deep links, and every SDK call, show up here.
          </Text>
        </Card>
      }
    />
  );
}

/**
 * One log entry: level badge, title, time and a collapsible JSON payload.
 *
 * @param { object } props - The log entry.
 * @returns { JSX.Element }
 * ----------------------------------------------------------------
 */
function LogItem({ entry }: { entry: LogEntry }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(true);
  const color = theme[entry.level];
  const hasData = entry.data !== undefined;

  return (
    <View style={[styles.item, { backgroundColor: theme.card, borderLeftColor: color }]}>
      <Pressable
        style={styles.itemHeader}
        onPress={() => setExpanded((value) => !value)}
        disabled={!hasData}>
        <Badge text={entry.level} color={color} />
        <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
          {entry.title}
        </Text>
        <Text style={[styles.time, { color: theme.muted }]}>{entry.time.toLocaleTimeString()}</Text>
      </Pressable>
      {hasData && expanded ? <JsonBlock value={entry.data} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  clear: {
    fontSize: 16,
    fontWeight: '600',
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
  },
  item: {
    borderRadius: 10,
    borderLeftWidth: 4,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  time: {
    fontSize: 12,
  },
});
