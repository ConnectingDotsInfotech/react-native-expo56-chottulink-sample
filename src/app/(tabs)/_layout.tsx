import { useTheme } from '@/constants/theme';
import { useChottuLinkLogs } from '@/services/chottulink';
import { NativeTabs } from 'expo-router/unstable-native-tabs';

export default function TabsLayout() {
  const theme = useTheme();
  const logCount = useChottuLinkLogs().length;

  return (
    <NativeTabs
      backgroundColor={theme.card}
      indicatorColor={theme.border}
      labelStyle={{ selected: { color: theme.primary } }}
      iconColor={{ selected: theme.primary }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Events</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.bullet.rectangle" md="receipt_long" />
        {logCount > 0 ? <NativeTabs.Trigger.Badge>{String(logCount)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="create-link">
        <NativeTabs.Trigger.Label>Create Link</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="link" md="add_link" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="attribution">
        <NativeTabs.Trigger.Label>Attribution</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar" md="insights" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
