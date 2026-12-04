import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal as RNModal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { FormScrollView, ScrollFieldProvider } from '@/components/ui/KeyboardScrollBody'
import { useKeyboardInset } from '@src/hooks/useKeyboardInset'
import Toast from 'react-native-toast-message'
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { toastConfig } from '@/components/ui/ToastConfig'
import { cn } from '@src/lib/cn'
import { Heading, Subtitle } from './Typography'
import type { ScrollView as RNScrollView } from 'react-native'
import type { RefObject } from 'react'

/** Matches tailwind `pb-7` — minimum footer padding on gesture-navigation devices. */
const FOOTER_PADDING_MIN = 28

type PortalApi = {
  set: (id: string, node: ReactNode) => void
  remove: (id: string) => void
}

type PortalStore = PortalApi & {
  subscribe: (listener: () => void) => () => void
  getVersion: () => number
  getNodes: () => Array<[string, ReactNode]>
}

const ModalPortalContext = createContext<PortalApi | null>(null)

function createPortalStore(): PortalStore {
  let version = 0
  const nodes = new Map<string, ReactNode>()
  const listeners = new Set<() => void>()
  const emit = () => {
    version += 1
    listeners.forEach((listener) => listener())
  }
  return {
    set(id, node) {
      nodes.set(id, node)
      emit()
    },
    remove(id) {
      if (!nodes.delete(id)) return
      emit()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getVersion: () => version,
    getNodes: () => Array.from(nodes.entries()),
  }
}

function PortalOutlet({ store }: { store: PortalStore }) {
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion)
  const entries = store.getNodes()
  if (entries.length === 0) return null
  return (
    <>
      {entries.map(([id, node]) => (
        <View key={id} pointerEvents="box-none" style={styles.portal}>
          {node}
        </View>
      ))}
    </>
  )
}

function ModalFrame({ children }: { children: ReactNode }) {
  const store = useRef(createPortalStore()).current
  const api = useMemo<PortalApi>(
    () => ({
      set: store.set,
      remove: store.remove,
    }),
    [store]
  )
  return (
    <ModalPortalContext.Provider value={api}>
      <View style={styles.frame}>
        {children}
        <PortalOutlet store={store} />
      </View>
    </ModalPortalContext.Provider>
  )
}

/** Draws `node` inside the open sheet instead of a second native modal. */
export function useInModalPortal(active: boolean, node: ReactNode): boolean {
  const portal = useContext(ModalPortalContext)
  const id = useId()

  useLayoutEffect(() => {
    if (!portal) return
    if (!active) {
      portal.remove(id)
      return
    }
    portal.set(id, node)
  })

  useLayoutEffect(() => {
    if (!portal) return
    return () => portal.remove(id)
  }, [portal, id])

  return portal != null
}

type Props = {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  scrollClassName?: string
  /** Sheet min height as a fraction of screen height (e.g. 0.5 = 50%). */
  minHeightRatio?: number
  /** Sheet max height as a fraction of screen height (e.g. 0.8 = 80%). */
  maxHeightRatio?: number
  /**
   * Optional ref to the internal ScrollView so forms can auto-scroll to
   * validation errors.
   */
  scrollViewRef?: RefObject<RNScrollView | null>
  /** When false, body is a flex View (for FlatList / VirtualizedList children). */
  bodyScroll?: boolean
}

export function SleekModal(props: Props) {
  const portal = useContext(ModalPortalContext)
  const nestedId = useId()

  useLayoutEffect(() => {
    if (!portal) return
    if (!props.isOpen) {
      portal.remove(nestedId)
      return
    }
    portal.set(nestedId, <SleekModalSheet {...props} />)
  })

  useLayoutEffect(() => {
    if (!portal) return
    return () => portal.remove(nestedId)
  }, [portal, nestedId])

  if (portal) return null

  return (
    <RNModal
      visible={props.isOpen}
      animationType="slide"
      transparent
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={props.onClose}
    >
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ModalFrame>
          <SleekModalSheet {...props} />
        </ModalFrame>
        {/* Above the sheet and any in-sheet portal, still inside this native modal. */}
        <Toast config={toastConfig} />
      </SafeAreaProvider>
    </RNModal>
  )
}

function SleekModalSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  scrollClassName,
  minHeightRatio,
  maxHeightRatio,
  scrollViewRef,
  bodyScroll = true,
}: Props) {
  const insets = useSafeAreaInsets()
  const keyboardHeight = useKeyboardInset()
  const { height: windowHeight } = useWindowDimensions()
  const usesSheetSizing = minHeightRatio != null || maxHeightRatio != null
  const sheetMinHeight = minHeightRatio != null ? windowHeight * minHeightRatio : undefined
  const sheetMaxHeight =
    maxHeightRatio != null ? windowHeight * maxHeightRatio : windowHeight * 0.92

  const footerBottomPadding = Math.max(insets.bottom, FOOTER_PADDING_MIN)
  const sheetScrollRef = useRef<RNScrollView>(null)
  const scrollExtraBottomPadding = footer ? 0 : Math.max(insets.bottom, 0)

  const [chromeHeight, setChromeHeight] = useState(0)
  const [footerHeight, setFooterHeight] = useState(0)
  const [contentHeight, setContentHeight] = useState(0)

  useEffect(() => {
    if (!isOpen) {
      setChromeHeight(0)
      setFooterHeight(0)
      setContentHeight(0)
    }
  }, [isOpen])

  const onChromeLayout = (e: LayoutChangeEvent) => {
    setChromeHeight(e.nativeEvent.layout.height)
  }

  const onFooterLayout = (e: LayoutChangeEvent) => {
    setFooterHeight(e.nativeEvent.layout.height)
  }

  const { sheetHeight, bodyHeight, scrollable } = useMemo(() => {
    if (!usesSheetSizing) {
      return { sheetHeight: undefined, bodyHeight: undefined, scrollable: false }
    }

    if (!bodyScroll) {
      const fixedHeight = sheetMinHeight ?? sheetMaxHeight
      const clamped = Math.min(sheetMaxHeight, Math.max(sheetMinHeight ?? fixedHeight, fixedHeight))
      const body = Math.max(0, clamped - chromeHeight - footerHeight)
      return {
        sheetHeight: clamped,
        bodyHeight: body,
        scrollable: false,
      }
    }

    const naturalHeight = chromeHeight + footerHeight + contentHeight
    const clamped = Math.min(
      sheetMaxHeight,
      Math.max(sheetMinHeight ?? naturalHeight, naturalHeight)
    )
    const body = Math.max(0, clamped - chromeHeight - footerHeight)

    return {
      sheetHeight: clamped,
      bodyHeight: body,
      scrollable: naturalHeight > sheetMaxHeight,
    }
  }, [
    usesSheetSizing,
    bodyScroll,
    chromeHeight,
    footerHeight,
    contentHeight,
    sheetMaxHeight,
    sheetMinHeight,
  ])

  const scrollContentContainerStyle = useMemo(() => {
    const base =
      usesSheetSizing && bodyHeight != null && !scrollable
        ? { minHeight: bodyHeight }
        : {}

    if (scrollExtraBottomPadding <= 0) {
      return Object.keys(base).length > 0 ? base : undefined
    }

    return {
      ...base,
      paddingBottom: 20 + scrollExtraBottomPadding,
    }
  }, [usesSheetSizing, bodyHeight, scrollable, scrollExtraBottomPadding])

  return (
    <View className="flex-1 justify-end">
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel="Close modal"
      >
        <View className="flex-1 bg-ink-overlay" />
      </Pressable>
      <KeyboardAvoidingView
        style={[styles.sheetHost, { maxHeight: sheetMaxHeight }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        <View
          className="bg-surface rounded-t-[32px] border border-gray-200 border-b-0 overflow-hidden"
          style={[
            styles.sheet,
            usesSheetSizing && sheetHeight != null
              ? { height: sheetHeight, maxHeight: sheetMaxHeight }
              : { maxHeight: sheetMaxHeight },
          ]}
        >
          <View onLayout={onChromeLayout}>
            <View className="self-center w-10 h-1 rounded-full bg-gray-200 mt-3" />
            <View className="flex-row items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <View className="flex-1 pr-4">
                <Heading className="text-[22px]">{title}</Heading>
                {subtitle ? (
                  <Subtitle className="mt-1 text-sm text-gray-500">{subtitle}</Subtitle>
                ) : null}
              </View>
              <Pressable onPress={onClose} hitSlop={12}>
                <View className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center">
                  <Text className="text-base font-bold text-ink">✕</Text>
                </View>
              </Pressable>
            </View>
          </View>

          {bodyScroll ? (
            <ScrollFieldProvider scrollRef={scrollViewRef ?? sheetScrollRef}>
            <FormScrollView
              scrollRef={scrollViewRef ?? sheetScrollRef}
              className={cn(!usesSheetSizing && 'max-h-[560px]', scrollClassName)}
              style={
                usesSheetSizing && bodyHeight != null
                  ? scrollable
                    ? { height: bodyHeight }
                    : { minHeight: bodyHeight }
                  : undefined
              }
              contentContainerClassName="px-6 py-5 gap-5"
              contentContainerStyle={[
                scrollContentContainerStyle,
                keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 24 } : null,
              ]}
              onContentSizeChange={usesSheetSizing ? (_, h) => setContentHeight(h) : undefined}
              scrollEnabled={usesSheetSizing ? scrollable || keyboardHeight > 0 : true}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
              showsVerticalScrollIndicator={usesSheetSizing && (scrollable || keyboardHeight > 0)}
            >
              {children}
            </FormScrollView>
            </ScrollFieldProvider>
          ) : (
            <View
              className="px-6 py-5 flex-1"
              style={
                usesSheetSizing && bodyHeight != null ? { height: bodyHeight, flex: 1 } : { flex: 1 }
              }
            >
              {children}
            </View>
          )}

          {footer ? (
            <View
              className="px-6 pt-3 border-t border-gray-100 bg-gray-50"
              style={{ paddingBottom: footerBottomPadding }}
              onLayout={onFooterLayout}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
  },
  portal: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
  },
  sheetHost: {
    width: '100%',
  },
  sheet: {
    width: '100%',
    flexDirection: 'column',
  },
})
