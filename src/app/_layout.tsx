import { initChottuLink, onDeepLinkResolved } from '@/services/chottulink';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

// Initialize once, as early as possible, so deferred links are not missed.
initChottuLink();

export default function RootLayout() {
  const scheme = useColorScheme();

  // Expo Router demo: every resolved ChottuLink opens the /link route.
  useEffect(
    () =>
      onDeepLinkResolved(({ url, metadata }) => {
        router.push({
          pathname: '/link',
          params: {
            url: url ?? '',
            shortLink: metadata?.originalURL ?? metadata?.shortLinkRaw ?? '',
            isDeferred: String(metadata?.isDeferred ?? false),
            resolvedAt: metadata?.resolvedAt ?? '',
          },
        });
      }),
    [],
  );

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="link" options={{ title: 'ChottuLink opened', presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
