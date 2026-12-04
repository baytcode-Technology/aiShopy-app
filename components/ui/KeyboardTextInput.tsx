import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { Keyboard, TextInput, View, type TextInputProps } from 'react-native'
import { useFieldFocusChain, useScrollFieldIntoView } from '@/components/ui/KeyboardScrollBody'

/**
 * Same TextInput look. Scrolls above the keyboard and Enter moves to the next field
 * when this input sits inside a form scroll.
 */
export const KeyboardTextInput = forwardRef<TextInput, TextInputProps>(function KeyboardTextInput(
  { onFocus, onSubmitEditing, returnKeyType, blurOnSubmit, multiline, ...props },
  ref,
) {
  const inputRef = useRef<TextInput>(null)
  const scrollField = useScrollFieldIntoView()
  const focusChain = useFieldFocusChain()

  useImperativeHandle(ref, () => inputRef.current as TextInput)

  useEffect(() => {
    const input = inputRef.current
    if (!input || !focusChain || multiline) return
    return focusChain.register(input)
  }, [focusChain, multiline])

  return (
    <TextInput
      ref={inputRef}
      {...props}
      multiline={multiline}
      returnKeyType={returnKeyType ?? (focusChain && !multiline ? 'next' : undefined)}
      blurOnSubmit={blurOnSubmit ?? (focusChain && !multiline ? false : undefined)}
      onSubmitEditing={(event) => {
        onSubmitEditing?.(event)
        if (onSubmitEditing || multiline || !focusChain || !inputRef.current) return
        if (!focusChain.focusNext(inputRef.current)) Keyboard.dismiss()
      }}
      onFocus={(event) => {
        onFocus?.(event)
        const field = inputRef.current
        if (!field || !scrollField) return
        requestAnimationFrame(() => scrollField.scrollFieldIntoView(field as unknown as View))
      }}
    />
  )
})
