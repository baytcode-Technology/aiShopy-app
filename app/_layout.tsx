import FontAwesome from '@expo/vector-icons/FontAwesome'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import '../global.css'
import 'react-native-reanimated'

import { SafeAreaProvider } from 'react-native-safe-area-context'
import Toast from 'react-native-toast-message'
import { AuthProvider } from '@src/contexts/auth-context'
import { StoreProvider } from '@src/contexts/store-context'
import { ChatSocketProvider } from '@src/contexts/chat-socket-context'
import { StoreNotificationsProvider } from '@src/contexts/store-notifications-context'
import { AppThemeProvider } from '@src/contexts/theme-context'
import { toastConfig } from '@/components/ui/ToastConfig'
import { prepareMetaTracking } from '@src/lib/meta-app-events'

export { ErrorBoundary } from 'expo-router'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  })

  useEffect(() => {
    if (error) throw error
  }, [error])

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync()
    }
  }, [loaded])

  useEffect(() => {
    void prepareMetaTracking()
  }, [])

  if (!loaded) {
    return null
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AuthProvider>
          <StoreProvider>
            <ChatSocketProvider>
              <StoreNotificationsProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="store-check" />
                  <Stack.Screen name="select-store" />
                  <Stack.Screen name="create-store" />
                  <Stack.Screen name="(store)" />
                  <Stack.Screen name="connect-whatsapp" />
                  <Stack.Screen name="whatsapp-oauth" options={{ animation: 'none' }} />
                  <Stack.Screen name="admin-dashboard" />
                  <Stack.Screen name="instagram-connect" />
                  <Stack.Screen name="instagram-oauth" options={{ animation: 'none' }} />
                  <Stack.Screen name="chat-boat" />
                  <Stack.Screen name="shop-policies" />
                  <Stack.Screen name="platform-support-inbox" />
                  <Stack.Screen name="platform-support" />
                  <Stack.Screen name="platform-admin" />
                  <Stack.Screen name="platform-admin-workspace" />
                  <Stack.Screen name="platform-admin-users" />
                  <Stack.Screen name="platform-admin-user" />
                  <Stack.Screen name="settings" />
                  <Stack.Screen name="ai-privacy" />
                  <Stack.Screen name="privacy-policy" />
                  <Stack.Screen name="terms" />
                  <Stack.Screen name="storefront" />
                  <Stack.Screen name="website-customize" />
                  <Stack.Screen name="template-preview" />
                  <Stack.Screen name="payment-methods" />
                  <Stack.Screen name="notifications" />
                  <Stack.Screen name="account-coming-soon" />
                  <Stack.Screen name="subscription" />
                  <Stack.Screen name="subscription-success" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
                </Stack>
                <Toast config={toastConfig} />
              </StoreNotificationsProvider>
            </ChatSocketProvider>
          </StoreProvider>
        </AuthProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  )
}
