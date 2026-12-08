/**
 * ChottuLink integration — every SDK call in this sample goes through this file.
 *
 * - initChottuLink()        initialize the SDK + subscribe to deep-link events
 * - handleChottuLink(url)   pass an incoming link to the SDK
 * - createDynamicLink(...)  create a short link
 * - attribution methods     getAttributionData, identify, trackLead, ...
 *
 * Every call and event is recorded in an in-memory log, shown on the Events tab
 * and mirrored to the console with the "[ChottuLink]" prefix.
 */
import { CHOTTULINK_API_KEY, CHOTTULINK_DOMAIN } from '@/constants/chottulink';
import * as Linking from 'expo-linking';
import { useSyncExternalStore } from 'react';
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import {
  ChottuLink,
  type RnCLAttributionData,
  type RnCLConversionMeta,
  type RnCLCustomerMeta,
  type RnCLLeadMeta,
} from 'react-native-chottulink-sdk';

const TAG = '[ChottuLink]';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LogLevel = 'success' | 'error' | 'info';

export type LogEntry = {
  id: number;
  level: LogLevel;
  title: string;
  time: Date;
  data?: unknown;
};

/** Payload of the `ChottuLinkDeepLinkResolved` native event. */
export type ResolvedDeepLink = {
  url?: string;
  metadata?: {
    isDeferred?: boolean;
    originalURL?: string | null;
    shortLinkRaw?: string | null;
    resolvedAt?: string;
  };
};

/** Payload of the `ChottuLinkDeepLinkError` native event. */
export type DeepLinkError = {
  originalURL?: string;
  error?: string;
};

export type DynamicLinkInput = Parameters<typeof ChottuLink.createDynamicLink>[0];

// ---------------------------------------------------------------------------
// Event log store (read in React via useChottuLinkLogs)
// ---------------------------------------------------------------------------

let logs: LogEntry[] = [];
let nextLogId = 1;
const logListeners = new Set<() => void>();

/**
 * Adds an entry to the event log and mirrors it to the console.
 *
 * @param { LogLevel } level - success | error | info.
 * @param { string } title - Short description, usually the method or event name.
 * @param { unknown } data - Optional payload, rendered as pretty JSON.
 * @returns {void}
 * ----------------------------------------------------------------
 */
export function addLog(level: LogLevel, title: string, data?: unknown): void {
  logs = [{ id: nextLogId++, level, title, time: new Date(), data }, ...logs];
  logListeners.forEach((listener) => listener());

  const print = level === 'error' ? console.warn : console.log;
  print(TAG, title, data === undefined ? '' : JSON.stringify(data, null, 2));
}

/**
 * Removes every entry from the event log.
 *
 * @returns {void}
 * ----------------------------------------------------------------
 */
export function clearLogs(): void {
  logs = [];
  logListeners.forEach((listener) => listener());
}

/**
 * React hook returning the event log, newest first.
 *
 * @returns { LogEntry[] } Current log entries.
 * ----------------------------------------------------------------
 */
export function useChottuLinkLogs(): LogEntry[] {
  return useSyncExternalStore(
    (listener) => {
      logListeners.add(listener);
      return () => logListeners.delete(listener);
    },
    () => logs,
  );
}

// ---------------------------------------------------------------------------
// Initialization & deep-link events
// ---------------------------------------------------------------------------

let isInitialized = false;
const resolvedListeners = new Set<(link: ResolvedDeepLink) => void>();

/**
 * Initializes the SDK and subscribes to its deep-link events.
 * Safe to call more than once; only the first call has an effect.
 *
 * @returns {void}
 * ----------------------------------------------------------------
 */
export function initChottuLink(): void {
  if (isInitialized || Platform.OS === 'web') {
    return;
  }
  isInitialized = true;

  try {
    ChottuLink.initializeChottuLink(CHOTTULINK_API_KEY);
    addLog('info', 'SDK initialized', { domain: CHOTTULINK_DOMAIN, platform: Platform.OS });
  } catch (error) {
    addLog('error', 'SDK initialization failed', toErrorData(error));
  }

  // Results (including deferred links) arrive asynchronously as native events.
  registerEventListeners();

  // Cold start: pass the link that launched the app, now that the SDK is ready.
  void handleInitialUrl();
}

/**
 * Reads the URL that launched the app and passes it to the SDK if it is a ChottuLink.
 * Links received while the app is running are handled in src/app/+native-intent.tsx.
 *
 * @returns { Promise<void> }
 * ----------------------------------------------------------------
 */
async function handleInitialUrl(): Promise<void> {
  const url = await Linking.getInitialURL();
  if (url && isChottuLinkUrl(url)) {
    addLog('info', 'Linking.getInitialURL', { url });
    handleChottuLink(url);
  }
}

/**
 * Subscribes to the SDK's native events. iOS emits through the
 * `ChottuLinkEventEmitter` native module; Android has no such module and
 * emits on the global device emitter, so `undefined` is passed there.
 *
 * @returns {void}
 * ----------------------------------------------------------------
 */
function registerEventListeners(): void {
  const emitter = new NativeEventEmitter(NativeModules.ChottuLinkEventEmitter ?? undefined);

  emitter.addListener('ChottuLinkDeepLinkResolved', (link: ResolvedDeepLink) => {
    addLog('success', 'ChottuLinkDeepLinkResolved', link);
    resolvedListeners.forEach((listener) => listener(link));
  });

  emitter.addListener('ChottuLinkDeepLinkError', (error: DeepLinkError) => {
    addLog('error', 'ChottuLinkDeepLinkError', error);
  });
}

/**
 * Registers a callback fired whenever a deep link (direct or deferred) resolves.
 *
 * @param { (link: ResolvedDeepLink) => void } listener - Called with the event payload.
 * @returns { () => void } Unsubscribe function.
 * ----------------------------------------------------------------
 */
export function onDeepLinkResolved(listener: (link: ResolvedDeepLink) => void): () => void {
  resolvedListeners.add(listener);
  return () => resolvedListeners.delete(listener);
}

/**
 * Checks whether a URL belongs to the configured ChottuLink domain.
 *
 * @param { string } url - Incoming URL or path.
 * @returns { boolean } True if the URL's host is the ChottuLink domain.
 * ----------------------------------------------------------------
 */
export function isChottuLinkUrl(url: string): boolean {
  try {
    return new URL(url).hostname === CHOTTULINK_DOMAIN;
  } catch {
    return false;
  }
}

/**
 * Passes an incoming ChottuLink URL to the SDK. The result arrives through the
 * `ChottuLinkDeepLinkResolved` / `ChottuLinkDeepLinkError` events.
 *
 * @param { string } url - The incoming deep-link URL.
 * @returns {void}
 * ----------------------------------------------------------------
 */
export function handleChottuLink(url: string): void {
  addLog('info', 'handleLink', { url });
  ChottuLink.handleLink(url);
}

// ---------------------------------------------------------------------------
// SDK methods (each call is logged with its input and result)
// ---------------------------------------------------------------------------

/**
 * Runs an SDK call and logs its input and result (or error).
 *
 * @param { string } method - SDK method name, used as the log title.
 * @param { unknown } input - Arguments sent, shown in the log.
 * @param { () => Promise<T> } call - The SDK call.
 * @returns { Promise<T> } The SDK result; rethrows on failure.
 * ----------------------------------------------------------------
 */
async function run<T>(method: string, input: unknown, call: () => Promise<T>): Promise<T> {
  try {
    const result = await call();
    addLog('success', method, { input, result });
    return result;
  } catch (error) {
    addLog('error', method, { input, error: toErrorData(error) });
    throw error;
  }
}

/**
 * Converts an unknown thrown value into loggable data.
 *
 * @param { unknown } error - Thrown value.
 * @returns { { code?: string; message: string } } Error code and message.
 * ----------------------------------------------------------------
 */
function toErrorData(error: unknown): { code?: string; message: string } {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  return { code, message: message ?? String(error) };
}

/**
 * Creates a short dynamic link.
 *
 * @param { DynamicLinkInput } link - Link options; `destinationURL` and `domain` are required.
 * @returns { Promise<{ shortURL: string }> } The created short link.
 * ----------------------------------------------------------------
 */
export function createDynamicLink(link: DynamicLinkInput): Promise<{ shortURL: string }> {
  return run('createDynamicLink', link, () => ChottuLink.createDynamicLink(link));
}

/**
 * Reads the cached install attribution (null when unavailable or opted out).
 *
 * @returns { Promise<RnCLAttributionData | null> } Attribution data or null.
 * ----------------------------------------------------------------
 */
export function getAttributionData(): Promise<RnCLAttributionData | null> {
  return run('getAttributionData', null, () => ChottuLink.getAttributionData());
}

/**
 * Links this device to a user in your system. Call after login / sign-up.
 *
 * @param { RnCLCustomerMeta } customer - `id` is required.
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function identify(customer: RnCLCustomerMeta): Promise<boolean> {
  return run('identify', customer, () => ChottuLink.identify(customer));
}

/**
 * Records a lead / sign-up event. `eventName` defaults to "signup".
 *
 * @param { RnCLLeadMeta | null } meta - Optional event name and metadata.
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function trackLead(meta: RnCLLeadMeta | null): Promise<boolean> {
  return run('trackLead', meta, () => ChottuLink.trackLead(meta));
}

/**
 * Records a revenue event. `revenue` must be greater than 0.
 *
 * @param { RnCLConversionMeta } meta - Conversion details.
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function trackConversion(meta: RnCLConversionMeta): Promise<boolean> {
  return run('trackConversion', meta, () => ChottuLink.trackConversion(meta));
}

/**
 * Records a custom event.
 *
 * @param { string } name - Event name (required).
 * @param { Record<string, unknown> | null } data - Optional event data.
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function trackEvent(name: string, data: Record<string, unknown> | null): Promise<boolean> {
  return run('trackEvent', { name, data }, () => ChottuLink.trackEvent(name, data));
}

/**
 * Sends queued analytics events immediately (best effort).
 *
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function flush(): Promise<boolean> {
  return run('flush', null, () => ChottuLink.flush());
}

/**
 * Clears the identified user. Pending events are flushed first.
 *
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function logout(): Promise<boolean> {
  return run('logout', null, () => ChottuLink.logout());
}

/**
 * Enables (true) or disables (false) analytics opt-out. Persisted by the SDK.
 *
 * @param { boolean } enabled - True to stop tracking.
 * @returns { Promise<boolean> }
 * ----------------------------------------------------------------
 */
export function setOptOut(enabled: boolean): Promise<boolean> {
  return run('setOptOut', { enabled }, () => ChottuLink.setOptOut(enabled));
}

/**
 * Reads the current opt-out state.
 *
 * @returns { Promise<boolean> } True if the user has opted out.
 * ----------------------------------------------------------------
 */
export function getIsOptedOut(): Promise<boolean> {
  return run('getIsOptedOut', null, () => ChottuLink.getIsOptedOut());
}
