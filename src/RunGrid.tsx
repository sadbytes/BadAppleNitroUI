import { memo, useCallback, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { COLUMNS, ROWS, cellEdges, readFrame, runBounds } from './frames'

export type BorderMode = 'off' | 'all' | 'updated' | 'rendered'
export type VideoGridRef = { showFrame: (frame: number) => void }
export type VideoGridProps = {
  ref: Ref<VideoGridRef>
  width: number
  height: number
  scale: number
  borderMode: BorderMode
}

const white = { background: 0xffffffff }
const black = { background: 0x000000ff }
const green = 0x00ff00ff
const hidden = { position: 'absolute', left: 0, top: 0, width: 0, height: 0 } as const

const Run = memo(function Run({ run, columns, rows, borderWidth, outlined, flash }: {
  run: number
  columns: number[]
  rows: number[]
  borderWidth: number
  outlined: boolean
  flash?: (clear: () => void) => () => void
}) {
  const ref = useRef<ViewRef | null>(null)
  const showingBorder = useRef(false)
  const layout = useMemo(() => {
    if (!run) return hidden
    const { row, first, end } = runBounds(run)
    return {
      position: 'absolute' as const,
      left: columns[first],
      top: rows[row],
      width: columns[end] - columns[first],
      height: rows[row + 1] - rows[row],
    }
  }, [run, columns, rows])

  function setOutline(visible: boolean) {
    const view = ref.current
    if (!view || showingBorder.current === visible) return
    view.setBorderColor(visible ? green : undefined)
    view.borderWidth = visible ? borderWidth : undefined
    showingBorder.current = visible
  }

  useLayoutEffect(() => {
    setOutline(run !== 0 && (outlined || flash !== undefined))
    if (run && flash) return flash(() => setOutline(false))
  })

  return <View ref={ref} layout={layout} style={white} />
})

export const RunGrid = memo(function RunGrid({ ref, width, height, scale, borderMode }: VideoGridProps) {
  const [{ frame, previousFrame }, setFrame] = useState({ frame: -1, previousFrame: -1 })
  const committedFrame = useRef(-1)
  const flashes = useMemo(() => new Set<() => void>(), [])
  const flashRequest = useRef(0)

  useImperativeHandle(ref, () => ({
    showFrame(next) {
      const previousFrame = committedFrame.current
      setFrame(current => current.frame === next ? current : { frame: next, previousFrame })
    },
  }), [])

  useLayoutEffect(() => { committedFrame.current = frame }, [frame])

  const flash = useCallback((clear: () => void) => {
    flashes.add(clear)
    if (!flashRequest.current) {
      flashRequest.current = requestAnimationFrame(() => {
        flashRequest.current = 0
        for (const clearFlash of flashes) clearFlash()
        flashes.clear()
      })
    }
    return () => { flashes.delete(clear) }
  }, [flashes])

  useLayoutEffect(() => () => {
    cancelAnimationFrame(flashRequest.current)
    flashRequest.current = 0
    flashes.clear()
  }, [flashes])

  const columns = useMemo(() => cellEdges(width, COLUMNS, scale), [width, scale])
  const rows = useMemo(() => cellEdges(height, ROWS, scale), [height, scale])
  const slots = useMemo(() => readFrame(frame), [frame])
  const previous = useMemo(() => borderMode === 'updated' ? readFrame(previousFrame) : undefined,
    [borderMode, previousFrame])

  return (
    <View layout={{ width, height }} style={black} isUserInteractionEnabled={false}>
      {slots.map((run, index) => (
        <Run
          key={index}
          run={run}
          columns={columns}
          rows={rows}
          borderWidth={1 / scale}
          outlined={borderMode === 'all' || (previous !== undefined && run !== previous[index])}
          flash={borderMode === 'rendered' ? flash : undefined}
        />
      ))}
    </View>
  )
})
