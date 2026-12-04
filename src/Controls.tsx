import { useLayoutEffect, useMemo, useRef } from 'react'
import { TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'

export function useTap(onTap: () => void) {
  const action = useRef(onTap)
  useLayoutEffect(() => { action.current = onTap }, [onTap])
  return useMemo(() => {
    const gesture = new TapGestureRecognizer()
    gesture.onTap = () => action.current()
    return [gesture]
  }, [])
}

export function Control({ label, onTap, primary = false }: {
  label: string
  onTap: () => void
  primary?: boolean
}) {
  const gestures = useTap(onTap)

  return (
    <View
      layout={{ minHeight: 44, flex: primary ? 1 : undefined, paddingHorizontal: 12,
        justifyContent: 'center', alignItems: 'center' }}
      style={{ background: primary ? '#ffffff' : '#343434', cornerRadius: 7 }}
      gestureRecognizers={gestures}
    >
      <Text color={primary ? '#111111' : '#ffffff'} fontSize={15} fontWeight="semibold" numberOfLines={1}>
        {label}
      </Text>
    </View>
  )
}
