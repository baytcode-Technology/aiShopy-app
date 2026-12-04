import { useEffect, useRef, useState } from 'react'
import {
  Keyboard,
  LayoutChangeEvent,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useFieldFocusChain, useScrollFieldIntoView } from '@/components/ui/KeyboardScrollBody'
import { cn } from '@src/lib/cn'
import Colors from '@src/theme/colors'
import { Label } from './Typography'

type Props = TextInputProps & {
  label: string
  error?: string
  containerClassName?: string
  inputClassName?: string
  containerStyle?: StyleProp<ViewStyle>
  /** Layout callback for scrolling to the first invalid field. */
  containerOnLayout?: (event: LayoutChangeEvent) => void
}

export function Input({
  label,
  error,
  className,
  containerClassName,
  inputClassName,
  containerStyle,
  containerOnLayout,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType,
  blurOnSubmit,
  multiline,
  ...props
}: Props) {
  const [focused, setFocused] = useState(false)
  const containerRef = useRef<View>(null)
  const inputRef = useRef<TextInput>(null)
  const scrollField = useScrollFieldIntoView()
  const focusChain = useFieldFocusChain()

  useEffect(() => {
    const input = inputRef.current
    if (!input || !focusChain || multiline) return
    return focusChain.register(input)
  }, [focusChain, multiline])

  return (
    <View
      ref={containerRef}
      className={cn('gap-2 mb-0.5 w-full', containerClassName)}
      style={containerStyle}
      onLayout={containerOnLayout}
    >
      <Label>{label}</Label>
      <TextInput
        ref={inputRef}
        placeholderTextColor={Colors.text.muted}
        selectionColor={Colors.brand.primary}
        className={cn(
          'w-full border rounded-2xl px-4 py-3.5 text-[15px] font-medium text-ink bg-gray-50 border-gray-200',
          focused && 'border-ink bg-surface',
          error && 'border-[#E11D48] bg-[#FFF1F2]',
          inputClassName,
          className
        )}
        {...props}
        multiline={multiline}
        returnKeyType={returnKeyType ?? (focusChain && !multiline ? 'next' : undefined)}
        blurOnSubmit={blurOnSubmit ?? (focusChain && !multiline ? false : undefined)}
        onSubmitEditing={(e) => {
          onSubmitEditing?.(e)
          if (onSubmitEditing || multiline || !focusChain || !inputRef.current) return
          if (!focusChain.focusNext(inputRef.current)) Keyboard.dismiss()
        }}
        onFocus={(e) => {
          setFocused(true)
          onFocus?.(e)
          const field = containerRef.current
          if (!field || !scrollField) return
          requestAnimationFrame(() => scrollField.scrollFieldIntoView(field))
        }}
        onBlur={(e) => {
          setFocused(false)
          onBlur?.(e)
        }}
      />
      {error ? (
        <Text className="text-[12px] font-medium text-[#E11D48] pl-0.5 mt-0.5">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
