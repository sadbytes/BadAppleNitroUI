import { ScrollView, ScrollViewContent, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { Control, useTap } from './Controls'
import { PIXEL_COUNT, RUN_VIEW_COUNT } from './frames'
import type { BorderMode } from './RunGrid'

export type Renderer = 'runs' | 'pixels' | 'opacity'

const rendererChoices = [
  { value: 'runs', title: 'White runs', detail: `${RUN_VIEW_COUNT.toLocaleString('en-US')} reusable rectangles` },
  { value: 'pixels', title: 'Individual pixels', detail: `${PIXEL_COUNT.toLocaleString('en-US')} views, one per pixel` },
  { value: 'opacity', title: 'Pixel opacity', detail: 'One view per pixel, optimized with borders off' },
] as const

const borderChoices = [
  { value: 'off', title: 'Off', detail: 'Hide all outlines' },
  { value: 'all', title: 'All borders', detail: 'Outline every visible view' },
  { value: 'updated', title: 'Updated only', detail: 'Outline views that change during playback' },
  { value: 'rendered', title: 'React renders', detail: 'Flash an outline when React commits a view' },
] as const

const white = '#ffffff'
const muted = '#bdbdbd'
const surface = '#191919'
const selectedColor = '#a4d8a8'

function Choice({ title, detail, selected, onTap, kind = 'radio' }: {
  title: string
  detail: string
  selected: boolean
  onTap: () => void
  kind?: 'radio' | 'switch'
}) {
  const gestures = useTap(onTap)
  return (
    <View
      layout={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56,
        paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1 }}
      style={{ background: surface, cornerRadius: 9, borderColor: selected ? selectedColor : '#2b2b2b' }}
      gestureRecognizers={gestures}
    >
      <View layout={{ flex: 1, gap: 3 }}>
        <Text color={white} fontSize={15} fontWeight="semibold">{title}</Text>
        <Text color={muted} fontSize={12}>{detail}</Text>
      </View>
      {kind === 'switch' ? (
        <View layout={{ width: 36, height: 20, paddingHorizontal: 3, flexDirection: 'row', alignItems: 'center',
          justifyContent: selected ? 'flex-end' : 'flex-start' }}
          style={{ background: selected ? selectedColor : '#505050', cornerRadius: 10 }}>
          <View layout={{ width: 14, height: 14 }}
            style={{ background: selected ? '#191919' : white, cornerRadius: 7 }} />
        </View>
      ) : (
        <View layout={{ width: 16, height: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }}
          style={{ borderColor: selected ? selectedColor : '#747474', cornerRadius: 8 }}>
          {selected && <View layout={{ width: 6, height: 6 }} style={{ background: selectedColor, cornerRadius: 3 }} />}
        </View>
      )}
    </View>
  )
}

export function SettingsScreen({ renderer, borderMode, showMetrics, onRenderer, onBorderMode, onShowMetrics, onBack }: {
  renderer: Renderer
  borderMode: BorderMode
  showMetrics: boolean
  onRenderer: (renderer: Renderer) => void
  onBorderMode: (mode: BorderMode) => void
  onShowMetrics: (show: boolean) => void
  onBack: () => void
}) {
  const insets = useSafeAreaInsets()

  return (
    <View style={{ background: '#101010' }} layout={{ flex: 1 }}>
      <View layout={{ paddingTop: insets.top + 8, paddingBottom: 12, paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Control label="Back" onTap={onBack} />
        <Text color={white} fontSize={23} fontWeight="semibold">Settings</Text>
      </View>
      <ScrollView layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingLeft: insets.left + 16, paddingRight: insets.right + 16,
          paddingBottom: insets.bottom + 16, gap: 20 }}>
          <View layout={{ gap: 8 }}>
            <Text color={white} fontSize={16} fontWeight="semibold">Renderer</Text>
            {rendererChoices.map(choice => (
              <Choice key={choice.value} title={choice.title} detail={choice.detail}
                selected={renderer === choice.value} onTap={() => onRenderer(choice.value)} />
            ))}
          </View>
          <View layout={{ gap: 8 }}>
            <Text color={white} fontSize={16} fontWeight="semibold">Display</Text>
            <Choice title="Show metrics" detail="View count and frame timing"
              kind="switch" selected={showMetrics} onTap={() => onShowMetrics(!showMetrics)} />
          </View>
          <View layout={{ gap: 8 }}>
            <Text color={white} fontSize={16} fontWeight="semibold">Borders</Text>
            {borderChoices.map(choice => (
              <Choice key={choice.value} title={choice.title} detail={choice.detail}
                selected={borderMode === choice.value} onTap={() => onBorderMode(choice.value)} />
            ))}
          </View>
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
