import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Text, View, useRootContext, useSafeAreaInsets } from 'nitro-ui-renderer'
import { Control } from './Controls'
import { FRAME_COUNT, PIXEL_COUNT, RUN_VIEW_COUNT } from './frames'
import { PixelGrid } from './PixelGrid'
import { RunGrid, type BorderMode, type VideoGridRef } from './RunGrid'
import { SettingsScreen, type Renderer } from './SettingsScreen'
import { usePlayback } from './usePlayback'

const white = '#ffffff'
const muted = '#d1d1d1'
const overlay = '#111111e8'
const blackPixel = { background: 0x000000ff }
const viewCounts = {
  runs: `${RUN_VIEW_COUNT.toLocaleString('en-US')} run views`,
  pixels: `${PIXEL_COUNT.toLocaleString('en-US')} pixel views`,
  opacity: `${PIXEL_COUNT.toLocaleString('en-US')} opacity views`,
}

export function App({ displayScale }: { displayScale: number }) {
  const controller = useRootContext()
  const insets = useSafeAreaInsets()
  const [size, setSize] = useState(() => {
    const { width, height } = controller.view.getFrame()
    return { width, height }
  })
  const grid = useRef<VideoGridRef>(null)
  const lastFrame = useRef(-1)
  const [renderer, setRenderer] = useState<Renderer>('runs')
  const [borderMode, setBorderMode] = useState<BorderMode>('off')
  const [showMetrics, setShowMetrics] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const usePixelOpacity = renderer === 'opacity' && borderMode === 'off'
  const showFrame = useCallback((frame: number) => {
    lastFrame.current = frame
    grid.current?.showFrame(frame)
  }, [])
  const { metrics, status, error, pause, toggle, restart } = usePlayback(showFrame)

  useLayoutEffect(() => {
    if (!settingsOpen && lastFrame.current >= 0) grid.current?.showFrame(lastFrame.current)
  }, [renderer, settingsOpen, usePixelOpacity])

  useLayoutEffect(() => {
    const listener = controller.addOnSizeChangedListener(setSize)
    const { width, height } = controller.view.getFrame()
    setSize({ width, height })
    return () => listener.remove()
  }, [controller])

  if (settingsOpen) {
    return (
      <SettingsScreen
        renderer={renderer}
        borderMode={borderMode}
        showMetrics={showMetrics}
        onRenderer={setRenderer}
        onBorderMode={setBorderMode}
        onShowMetrics={setShowMetrics}
        onBack={() => setSettingsOpen(false)}
      />
    )
  }

  const frameUnits = Math.floor(Math.min(
    Math.round(size.width * displayScale) / 4,
    Math.round(size.height * displayScale) / 3,
  ))
  const frameWidth = frameUnits * 4 / displayScale
  const frameHeight = frameUnits * 3 / displayScale
  const progress = metrics.frame / FRAME_COUNT
  const playLabel = { ready: 'Play', playing: 'Pause', paused: 'Resume', finished: 'Play again' }[status]
  const gridProps = { ref: grid, width: frameWidth, height: frameHeight, scale: displayScale, borderMode }

  return (
    <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }} style={blackPixel}>
      {renderer === 'runs' ? <RunGrid {...gridProps} /> : (
        <PixelGrid key={usePixelOpacity ? 'opacity' : 'color'} {...gridProps} useOpacity={usePixelOpacity} />
      )}

      <View
        layout={{ position: 'absolute', top: insets.top + 12, left: insets.left + 12,
          right: insets.right + 12, flexDirection: 'row', alignItems: 'flex-start',
          justifyContent: showMetrics ? 'space-between' : 'flex-end', gap: 8 }}
      >
        {showMetrics && (
          <View layout={{ paddingHorizontal: 9, paddingVertical: 6 }}
            style={{ background: overlay, cornerRadius: 5 }}>
            <Text color={white} fontSize={11} fontWeight="semibold">
              {`${viewCounts[renderer]} · ${metrics.refreshFps ?? '—'} refresh fps`}
            </Text>
            {metrics.longestGapMs > 0 && (
              <Text color={muted} fontSize={11}>
                {`${metrics.skipped} skipped · ${metrics.longestGapMs} ms max gap`}
              </Text>
            )}
          </View>
        )}
        <Control label="Settings" onTap={() => {
          pause()
          setSettingsOpen(true)
        }} />
      </View>

      <View layout={{ position: 'absolute', left: insets.left + 12, right: insets.right + 12,
        bottom: insets.bottom + 12, alignItems: 'center' }}>
        <View layout={{ width: '100%', maxWidth: 480, padding: 10, gap: 8 }}
          style={{ background: overlay, cornerRadius: 10 }}>
          <Text color={muted} fontSize={11}>
            {error ?? `${metrics.frame.toLocaleString('en-US')} / ${FRAME_COUNT.toLocaleString('en-US')} frames`}
          </Text>
          <View layout={{ height: 2 }} style={{ background: '#575757' }}>
            <View layout={{ width: `${progress * 100}%`, height: 2 }} style={{ background: white }} />
          </View>
          <View layout={{ flexDirection: 'row', gap: 8 }}>
            <Control label={playLabel} onTap={toggle} primary />
            {(status === 'playing' || status === 'paused') && <Control label="Restart" onTap={restart} />}
          </View>
        </View>
      </View>
    </View>
  )
}
