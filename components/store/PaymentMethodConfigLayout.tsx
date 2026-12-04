import { useRef, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { FormScrollView, ScrollFieldProvider } from '@/components/ui/KeyboardScrollBody'
import { useKeyboardInset } from '@src/hooks/useKeyboardInset'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Screen, ScreenBody } from '@/components/ui/Screen'
import { ScreenHeader } from '@/components/ui/ScreenHeader'

type Props = {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  onBack?: () => void
}

export function PaymentMethodConfigLayout({ title, subtitle, children, footer, onBack }: Props) {
  const insets = useSafeAreaInsets()
  const keyboardHeight = useKeyboardInset()
  const scrollRef = useRef<ScrollView>(null)

  return (
    <Screen>
      <ScreenHeader title={title} subtitle={subtitle} onBack={onBack ?? (() => router.back())} />
      <ScreenBody className="flex-1">
        <ScrollFieldProvider scrollRef={scrollRef}>
        <FormScrollView
          scrollRef={scrollRef}
          className="flex-1"
          contentContainerClassName="px-5 pt-2 pb-6 gap-4 grow"
          contentContainerStyle={keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 24 } : undefined}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </FormScrollView>
        </ScrollFieldProvider>
        {footer ? (
          <View
            className="w-full px-5 pt-3 border-t border-gray-100 bg-surface"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <View className="w-full max-w-full overflow-hidden">{footer}</View>
          </View>
        ) : null}
      </ScreenBody>
    </Screen>
  )
}
