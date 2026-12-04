import { Modal as RNModal, Pressable, StyleSheet, Text, View } from 'react-native'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { Button } from '@/components/ui/Button'
import { useInModalPortal } from '@/components/ui/Modal'
import { cn } from '@src/lib/cn'
import { Heading } from './Typography'

const DANGER = '#E11D48'

type Props = {
  visible: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: 'danger' | 'primary'
  tone?: 'default' | 'danger'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmCard({
  title,
  message,
  confirmLabel,
  cancelLabel,
  confirmVariant = 'primary',
  tone = 'default',
  loading,
  onConfirm,
  onCancel,
}: Props) {
  const danger = tone === 'danger' || confirmVariant === 'danger'

  return (
    <View className="flex-1 justify-center px-6">
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={loading ? undefined : onCancel}
        accessibilityLabel="Dismiss"
      >
        <View className="flex-1 bg-ink-overlay" />
      </Pressable>

      <View
        className={cn(
          'bg-surface rounded-3xl border p-6',
          danger ? 'border-[#E11D48]' : 'border-gray-200',
        )}
      >
        {danger ? (
          <View className="w-11 h-11 rounded-2xl bg-[#FFE4E6] items-center justify-center mb-4">
            <FontAwesome name="exclamation-triangle" size={18} color={DANGER} />
          </View>
        ) : null}
        <Heading className={cn('text-xl mb-2', danger ? 'text-[#E11D48]' : 'text-ink')}>
          {title}
        </Heading>
        <Text className="text-[15px] leading-[22px] mb-6 text-ink">{message}</Text>

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              label={cancelLabel ?? 'Cancel'}
              variant="outline"
              onPress={onCancel}
              disabled={loading}
            />
          </View>
          <View className="flex-1">
            <Button
              label={confirmLabel ?? 'Confirm'}
              variant={danger ? 'danger' : 'primary'}
              loading={loading}
              onPress={onConfirm}
              className={danger ? 'bg-[#E11D48] border-[#E11D48]' : undefined}
              labelClassName={danger ? 'text-white' : undefined}
              spinnerColor={danger ? '#FFFFFF' : undefined}
            />
          </View>
        </View>
      </View>
    </View>
  )
}

export function ConfirmDialog(props: Props) {
  const inSheet = useInModalPortal(props.visible, <ConfirmCard {...props} />)
  if (inSheet) return null

  return (
    <RNModal
      visible={props.visible}
      transparent
      animationType="fade"
      onRequestClose={props.loading ? undefined : props.onCancel}
    >
      <ConfirmCard {...props} />
    </RNModal>
  )
}
