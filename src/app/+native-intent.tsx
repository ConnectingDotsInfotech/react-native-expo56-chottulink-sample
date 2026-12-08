import { handleChottuLink, isChottuLinkUrl } from '@/services/chottulink';

/**
 * Expo Router hook for incoming system URLs.
 * ChottuLink URLs open the home tab. Links received while the app is running
 * are passed to the SDK here; the launch link (initial) is passed by
 * initChottuLink() via Linking.getInitialURL(), once the SDK is initialized.
 * The SDK then emits ChottuLinkDeepLinkResolved, which routes to /link
 * (see src/app/_layout.tsx). All other URLs go through normal routing.
 *
 * @param { { path: string; initial: boolean } } params - Incoming URL and whether it launched the app.
 * @returns { string } The path Expo Router should navigate to.
 * ----------------------------------------------------------------
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  if (!isChottuLinkUrl(path)) {
    return path;
  }
  if (!initial) {
    handleChottuLink(path);
  }
  return '/';
}
