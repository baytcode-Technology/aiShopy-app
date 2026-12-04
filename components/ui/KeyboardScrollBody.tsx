import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  Dimensions,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native'
import { cn } from '@src/lib/cn'
import { useKeyboardInset } from '@src/hooks/useKeyboardInset'

type ScrollFieldContextValue = {
  scrollFieldIntoView: (field: View) => void
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
}

const ScrollFieldContext = createContext<ScrollFieldContextValue | null>(null)

export function useScrollFieldIntoView(): ScrollFieldContextValue | null {
  return useContext(ScrollFieldContext)
}

type FieldFocusChain = {
  register: (input: TextInput) => () => void
  focusNext: (input: TextInput) => boolean
}

const FieldFocusContext = createContext<FieldFocusChain | null>(null)

export function useFieldFocusChain(): FieldFocusChain | null {
  return useContext(FieldFocusContext)
}

/** Enter moves to the next Input mounted inside this provider, in visual order. */
export function FieldFocusProvider({ children }: { children: ReactNode }) {
  const inputs = useRef<TextInput[]>([])
  const value = useMemo<FieldFocusChain>(
    () => ({
      register(input) {
        if (!inputs.current.includes(input)) inputs.current.push(input)
        return () => {
          inputs.current = inputs.current.filter((item) => item !== input)
        }
      },
      focusNext(input) {
        const index = inputs.current.indexOf(input)
        const next = index >= 0 ? inputs.current[index + 1] : undefined
        if (!next) return false
        next.focus()
        return true
      },
    }),
    [],
  )
  return <FieldFocusContext.Provider value={value}>{children}</FieldFocusContext.Provider>
}

/** Scroll the focused field into the open area. Does not change the closed layout. */
export function useScrollFieldController(
  scrollRef: RefObject<ScrollView | null>,
  /** Extra pixels kept between the field and the keyboard. Full-screen pages need more than sheets. */
  clearance = 12,
) {
  const focusedField = useRef<View | null>(null)
  const scrollY = useRef(0)
  const keyboardHeight = useRef(0)
  const clearanceRef = useRef(clearance)
  clearanceRef.current = clearance

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = event.nativeEvent.contentOffset.y
  }, [])

  const scrollFieldIntoView = useCallback(
    (field: View) => {
      focusedField.current = field
      const scroll = scrollRef.current
      if (!scroll) return
      field.measureInWindow((_x, winY, _w, height) => {
        const kb = keyboardHeight.current
        if (kb <= 0) return
        const windowH = Dimensions.get('window').height
        const gap = clearanceRef.current
        const visibleBottom = windowH - kb - gap
        const fieldBottom = winY + height
        if (winY >= 8 && fieldBottom <= visibleBottom) return
        const delta = fieldBottom - visibleBottom + 8
        scroll.scrollTo({ y: Math.max(0, scrollY.current + delta), animated: true })
      })
    },
    [scrollRef],
  )

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showSub = Keyboard.addListener(showEvent, (event) => {
      keyboardHeight.current = event.endCoordinates.height
      const field = focusedField.current
      if (!field) return
      requestAnimationFrame(() => scrollFieldIntoView(field))
      if (clearanceRef.current > 20) {
        setTimeout(() => scrollFieldIntoView(field), 80)
      }
    })
    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeight.current = 0
      focusedField.current = null
    })
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [scrollFieldIntoView])

  return { scrollFieldIntoView, onScroll }
}

/** ScrollView that reports its offset so a focused field can move above the keyboard. */
export function FormScrollView({
  scrollRef,
  onScroll,
  ...props
}: ScrollViewProps & { scrollRef: RefObject<ScrollView | null> }) {
  const field = useScrollFieldIntoView()
  return (
    <ScrollView
      ref={scrollRef}
      scrollEventThrottle={16}
      {...props}
      onScroll={(event) => {
        field?.onScroll(event)
        onScroll?.(event)
      }}
    />
  )
}

export function ScrollFieldProvider({
  scrollRef,
  children,
}: {
  scrollRef: RefObject<ScrollView | null>
  children: ReactNode
}) {
  const api = useScrollFieldController(scrollRef)
  return (
    <ScrollFieldContext.Provider value={api}>
      <FieldFocusProvider>{children}</FieldFocusProvider>
    </ScrollFieldContext.Provider>
  )
}

export type KeyboardScrollBodyProps = ScrollViewProps & {
  children: ReactNode
  className?: string
  contentContainerClassName?: string
  /** Extra space under the last field when the keyboard is closed. */
  closedBottomPadding?: number
  /** Extra space above the keyboard when it is open. */
  openBottomGap?: number
  /**
   * When false, the parent already lifts above the keyboard (e.g. modal sheet
   * margin). Still scrolls the focused field into view.
   */
  applyKeyboardPadding?: boolean
}

/**
 * Scroll body that pads for the keyboard and scrolls the focused field into the
 * visible band. Use for screens, modals, auth, and payment forms.
 */
export const KeyboardScrollBody = forwardRef<ScrollView, KeyboardScrollBodyProps>(
  function KeyboardScrollBody(
    {
      children,
      className,
      contentContainerClassName,
      showsVerticalScrollIndicator = false,
      keyboardShouldPersistTaps = 'handled',
      contentContainerStyle,
      closedBottomPadding = 32,
      openBottomGap = 24,
      applyKeyboardPadding = true,
      ...props
    },
    ref,
  ) {
    const keyboardInset = useKeyboardInset()
    const keyboardHeight = applyKeyboardPadding ? keyboardInset : 0
    const scrollRef = useRef<ScrollView>(null)

    useImperativeHandle(ref, () => scrollRef.current as ScrollView)

    const { scrollFieldIntoView, onScroll } = useScrollFieldController(scrollRef, 72)

    return (
      <ScrollFieldContext.Provider value={{ scrollFieldIntoView, onScroll }}>
        <FieldFocusProvider>
        <FormScrollView
          scrollRef={scrollRef}
          className={cn('flex-1', className)}
          contentContainerClassName={cn(
            keyboardHeight > 0 ? '' : undefined,
            contentContainerClassName,
          )}
          contentContainerStyle={[
            contentContainerStyle,
            keyboardHeight > 0
              ? { paddingBottom: keyboardHeight + openBottomGap }
              : closedBottomPadding > 0
                ? { paddingBottom: closedBottomPadding }
                : null,
          ]}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          automaticallyAdjustKeyboardInsets
          {...props}
        >
          {children}
        </FormScrollView>
        </FieldFocusProvider>
      </ScrollFieldContext.Provider>
    )
  },
)
