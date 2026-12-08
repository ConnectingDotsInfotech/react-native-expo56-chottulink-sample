# ChottuLink React Native SDK — Expo 56 sample

A minimal Expo Router app showing how to integrate [`react-native-chottulink-sdk`](https://www.npmjs.com/package/react-native-chottulink-sdk): deep-link handling, link creation and attribution.

## Tested with

| Package | Version |
| --- | --- |
| Expo SDK | 56.0.24 |
| React Native | 0.85.3 (New Architecture, Hermes) |
| React | 19.2.3 |
| Expo Router | 56.2.22 |
| TypeScript | 6.0.3 |
| react-native-chottulink-sdk | 1.1.2 |

## What's inside

| Tab | Shows |
| --- | --- |
| **Events** | Every SDK event (`ChottuLinkDeepLinkResolved`, `ChottuLinkDeepLinkError`) and method result, as pretty JSON |
| **Create Link** | `createDynamicLink()` with all options. Only `destinationURL` and `domain` are required. Copy and share the result |
| **Attribution** | `getAttributionData`, `identify`, `trackLead`, `trackConversion`, `trackEvent`, `flush`, `logout`, `setOptOut`, `getIsOptedOut` |

**Expo Router demo:** every resolved ChottuLink opens the `/link` route with the link details.

```
src/
├── app/
│   ├── _layout.tsx         # Root stack: initializes the SDK, routes resolved links to /link
│   ├── +native-intent.tsx  # Hands incoming ChottuLink URLs to the SDK
│   ├── link.tsx            # Demo route opened for every resolved link
│   └── (tabs)/             # Events, Create Link, Attribution
├── services/chottulink.ts  # The whole SDK integration, in one file
├── constants/chottulink.ts # API key and domain
├── constants/theme.ts
└── components/ui.tsx
```

## Setup

1. **Configure the dashboard** ([app.chottulink.com](https://app.chottulink.com)): enable the iOS app (Team ID + bundle ID) and the Android app (package name + SHA-256 fingerprint).

2. **Set your key and domain** in `src/constants/chottulink.ts`:

   ```ts
   export const CHOTTULINK_API_KEY = 'YOUR_CHOTTULINK_API_KEY';
   export const CHOTTULINK_DOMAIN = 'yourapp.chottu.link';
   ```

3. **Update `app.json`**: replace the placeholders with the same domain and your own IDs:
   - `ios.bundleIdentifier` (`com.yourcompany.chottulinksample`), `ios.appleTeamId` (`YOUR_APPLE_TEAM_ID`), `ios.associatedDomains` (`applinks:yourapp.chottu.link`)
   - `android.package` (`com.yourcompany.chottulinksample`), `android.intentFilters[0].data[0].host` (`yourapp.chottu.link`)

4. **Install and run.** The SDK has native code, so it needs a development build. Expo Go won't work.

   ```bash
   npm install
   npx expo prebuild --clean   # rerun whenever app.json or native dependencies change
   npx expo run:android        # or: npx expo run:ios
   ```

### Standalone Android APK (no dev server)

A release build bundles the JavaScript into the APK, so it runs without Metro:

```bash
npx expo prebuild --platform android --clean
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

Release builds are signed with the debug key by default. For App Links to open the app directly, add that key's SHA-256 (`./gradlew signingReport`) to the dashboard.

## Integration in short

```ts
import { ChottuLink } from 'react-native-chottulink-sdk';

ChottuLink.initializeChottuLink(API_KEY);   // once, at startup
ChottuLink.handleLink(url);                 // for each incoming link
```

- **Incoming links:**
  - **Launch link (cold start):** `initChottuLink()` reads `Linking.getInitialURL()` after init and passes it to `handleLink`.
  - **While the app is running:** `src/app/+native-intent.tsx` (Expo Router's `redirectSystemPath`) checks the URL's host and passes it to `handleLink`.
  - On Android, the SDK also reads link intents natively, so there `handleLink` has no effect.
- **Results:** the SDK emits `ChottuLinkDeepLinkResolved` / `ChottuLinkDeepLinkError`. Listen through `NativeEventEmitter`:
  - On iOS, pass `NativeModules.ChottuLinkEventEmitter`.
  - On Android, that module doesn't exist, so pass `undefined`. The events are emitted on the global device emitter.

  See `registerEventListeners()` in `src/services/chottulink.ts`.

The SDK needs no extra native dependencies or config plugins beyond `expo-dev-client`. Everything else is set in `app.json`. (`expo-clipboard` is used only by this sample's Copy button.)

## Testing a link

```bash
# Android
adb shell am start -a android.intent.action.VIEW -d "https://yourapp.chottu.link/<path>"

# iOS simulator
xcrun simctl openurl booted "https://yourapp.chottu.link/<path>"
```

Logs are prefixed with `[ChottuLink]` in the Metro console. Native logs use the tag `ChottuLinkModule` in Logcat.

## Troubleshooting

- **`./gradlew clean` fails with a CMake "not an existing directory" error:** a known React Native issue. Delete the build folders instead: `cd android && rm -rf app/.cxx app/build build .gradle`.
- **Link opens the browser instead of the app (Android):** App Links verification failed. Check the package name and SHA-256 on the dashboard, then run `adb shell pm get-app-links <your.package>`.

Docs: [Expo setup](https://docs.chottulink.com/get-started/expo-setup) · [Attribution](https://docs.chottulink.com/attribution)
