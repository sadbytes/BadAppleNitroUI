import { memo, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'
import pixelData from './assets/playback/pixel-data'
import { COLUMNS, PIXEL_COUNT, ROWS, cellEdges } from './frames'
import type { BorderMode, VideoGridProps } from './RunGrid'

const WORDS_PER_FRAME = PIXEL_COUNT / 32
const black = { background: 0x000000ff }
const white = 0xffffffff
const transparentWhite = { background: white, opacity: 0 }
const green = 0x00ff00ff

let pixelFrames: Uint32Array | undefined

function updateBits(word: number, before: number, after: number, update: (index: number, on: boolean) => void) {
  let changed = before ^ after
  while (changed !== 0) {
    const bit = changed & -changed
    update(word * 32 + 31 - Math.clz32(bit), (after & bit) !== 0)
    changed ^= bit
  }
}

function createPainter(views: (ViewRef | null)[], borderWidth: number, useOpacity: boolean) {
  const frames = pixelFrames ??= new Uint32Array(Uint8Array.fromBase64(pixelData).buffer)
  const updated = new Uint32Array(WORDS_PER_FRAME)
  const rendered = new Uint32Array(WORDS_PER_FRAME)
  const outlined = new Uint32Array(WORDS_PER_FRAME)
  let borderMode: BorderMode = 'off'
  let previousFrame = -1
  let renderRequest = 0
  let hasRenders = false

  function setPixel(index: number, lit: boolean) {
    const view = views[index]
    if (!view) return
    if (useOpacity) {
      view.opacity = lit ? 1 : 0
    } else {
      view.setBackgroundColor(lit ? white : black.background)
      updated[index >>> 5] |= 1 << (index & 31)
    }
  }

  function setOutline(index: number, visible: boolean) {
    const view = views[index]
    if (!view) return
    view.setBorderColor(visible ? green : undefined)
    view.borderWidth = visible ? borderWidth : undefined
  }

  function drawBorders() {
    const selected = borderMode === 'rendered' ? rendered : updated
    for (let word = 0; word < WORDS_PER_FRAME; word++) {
      const next = borderMode === 'off' ? 0 : borderMode === 'all' ? 0xffffffff : selected[word]
      updateBits(word, outlined[word], next, setOutline)
      outlined[word] = next
    }
  }

  function showFrame(frame: number) {
    if (frame < 0 || frame === previousFrame) return
    updated.fill(0)
    for (let word = 0; word < WORDS_PER_FRAME; word++) {
      const before = previousFrame < 0 ? 0 : frames[previousFrame * WORDS_PER_FRAME + word]
      updateBits(word, before, frames[frame * WORDS_PER_FRAME + word], setPixel)
    }
    previousFrame = frame
    if (borderMode === 'updated') drawBorders()
  }

  function flashRendered() {
    renderRequest = 0
    drawBorders()
    if (hasRenders) {
      hasRenders = false
      rendered.fill(0)
      renderRequest = requestAnimationFrame(flashRendered)
    }
  }

  function recordRender(index: number) {
    if (borderMode !== 'rendered') return
    rendered[index >>> 5] |= 1 << (index & 31)
    hasRenders = true
    if (!renderRequest) renderRequest = requestAnimationFrame(flashRendered)
  }

  function cancelFlash() {
    cancelAnimationFrame(renderRequest)
    renderRequest = 0
    hasRenders = false
    rendered.fill(0)
  }

  function setBorderMode(mode: BorderMode) {
    if (borderMode === 'rendered') cancelFlash()
    borderMode = mode
    drawBorders()
  }

  return { showFrame, recordRender, cancelFlash, setBorderMode }
}

function Pixel({ index, columns, rows, attach, recordRender, useOpacity }: {
  index: number
  columns: number[]
  rows: number[]
  attach: (view: ViewRef | null) => void
  recordRender: (index: number) => void
  useOpacity: boolean
}) {
  const column = index % COLUMNS
  const row = Math.floor(index / COLUMNS)
  useLayoutEffect(() => { recordRender(index) })
  return (
    <View
      ref={attach}
      layout={{
        position: 'absolute',
        left: columns[column],
        top: rows[row],
        width: columns[column + 1] - columns[column],
        height: rows[row + 1] - rows[row],
      }}
      style={useOpacity ? transparentWhite : black}
    />
  )
}

export const PixelGrid = memo(function PixelGrid({
  ref, width, height, scale, borderMode, useOpacity,
}: VideoGridProps & { useOpacity: boolean }) {
  const views = useRef<(ViewRef | null)[]>([])
  const painter = useMemo(() => createPainter(views.current, 1 / scale, useOpacity), [scale, useOpacity])
  const attach = useMemo(() => Array.from({ length: PIXEL_COUNT }, (_, index) =>
    (view: ViewRef | null) => { views.current[index] = view },
  ), [])
  const cells = useMemo(() => {
    const columns = cellEdges(width, COLUMNS, scale)
    const rows = cellEdges(height, ROWS, scale)
    return attach.map((setView, index) =>
      <Pixel key={index} index={index} columns={columns} rows={rows} attach={setView}
        recordRender={painter.recordRender} useOpacity={useOpacity} />,
    )
  }, [attach, width, height, scale, painter, useOpacity])

  useImperativeHandle(ref, () => ({ showFrame: painter.showFrame }), [painter])
  useLayoutEffect(() => { painter.setBorderMode(borderMode) }, [borderMode, painter])
  useLayoutEffect(() => painter.cancelFlash, [painter])

  return (
    <View layout={{ width, height }} style={black} isUserInteractionEnabled={false}>
      {cells}
    </View>
  )
})
