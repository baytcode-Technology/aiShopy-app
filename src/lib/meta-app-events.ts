import { Platform } from 'react-native'

const SUBSCRIPTION_CONTENT_ID = 'aishopy_business_monthly'

type FacebookSdk = typeof import('react-native-fbsdk-next')
type RegistrationMethod = 'email' | 'google' | 'apple'

let sdkPromise: Promise<FacebookSdk | null> | null = null
let preparing: Promise<void> | null = null

function loadSdk(): Promise<FacebookSdk | null> {
  if (Platform.OS === 'web') return Promise.resolve(null)
  if (!sdkPromise) {
    sdkPromise = import('react-native-fbsdk-next').catch(() => null)
  }
  return sdkPromise
}

function eventName(
  sdk: FacebookSdk,
  key: keyof FacebookSdk['AppEventsLogger']['AppEvents'],
  fallback: string
): string {
  return sdk.AppEventsLogger.AppEvents?.[key] || fallback
}

function paramName(
  sdk: FacebookSdk,
  key: keyof FacebookSdk['AppEventsLogger']['AppEventParams'],
  fallback: string
): string {
  return sdk.AppEventsLogger.AppEventParams?.[key] || fallback
}

/**
 * Asks for iOS tracking permission, then starts the Facebook SDK.
 * Install and app-open events are logged by the SDK after this.
 * Safe to call more than once. No-ops on web and in Expo Go.
 */
export function prepareMetaTracking(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve()
  if (!preparing) {
    preparing = startMetaTracking().catch(() => {
      preparing = null
    })
  }
  return preparing
}

async function startMetaTracking(): Promise<void> {
  const sdk = await loadSdk()
  if (!sdk) return

  if (Platform.OS === 'ios') {
    const { requestTrackingPermissionsAsync } = await import('expo-tracking-transparency')
    const { status } = await requestTrackingPermissionsAsync()
    await sdk.Settings.setAdvertiserTrackingEnabled(status === 'granted')
  }

  sdk.Settings.initializeSDK()
}

async function record(write: (sdk: FacebookSdk) => void): Promise<void> {
  try {
    await prepareMetaTracking()
    const sdk = await loadSdk()
    if (!sdk) return
    write(sdk)
    sdk.AppEventsLogger.flush()
  } catch {
    // The native SDK exists only after a new dev-client or store build.
  }
}

export function logMetaCompleteRegistration(method: RegistrationMethod): void {
  void record((sdk) => {
    sdk.AppEventsLogger.logEvent(
      eventName(sdk, 'CompletedRegistration', 'fb_mobile_complete_registration'),
      {
        [paramName(sdk, 'RegistrationMethod', 'fb_registration_method')]: method,
      }
    )
  })
}

export function logMetaStartTrial(): void {
  void record((sdk) => {
    sdk.AppEventsLogger.logEvent(eventName(sdk, 'StartTrial', 'StartTrial'), {
      [paramName(sdk, 'ContentID', 'fb_content_id')]: SUBSCRIPTION_CONTENT_ID,
      [paramName(sdk, 'ContentType', 'fb_content_type')]: 'subscription',
    })
  })
}

export function logMetaSubscriptionPurchase(input: {
  amount: number
  currency: string
}): void {
  const amount = input.amount
  const currency = input.currency.trim().toUpperCase()
  if (!Number.isFinite(amount) || amount <= 0 || currency.length !== 3) return

  void record((sdk) => {
    const params = {
      [paramName(sdk, 'ContentID', 'fb_content_id')]: SUBSCRIPTION_CONTENT_ID,
      [paramName(sdk, 'ContentType', 'fb_content_type')]: 'subscription',
      [paramName(sdk, 'Currency', 'fb_currency')]: currency,
    }
    sdk.AppEventsLogger.logPurchase(amount, currency, params)
    sdk.AppEventsLogger.logEvent(
      eventName(sdk, 'Subscribe', 'Subscribe'),
      amount,
      params
    )
  })
}
