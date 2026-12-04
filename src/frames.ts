import data, { COLUMNS, FRAME_COUNT, ROWS, RUN_VIEW_COUNT } from './assets/playback/frame-data'

export { COLUMNS, FRAME_COUNT, ROWS, RUN_VIEW_COUNT }
export const PIXEL_COUNT = COLUMNS * ROWS

export function cellEdges(length: number, count: number, scale: number) {
  const physicalLength = Math.round(length * scale)
  return Array.from({ length: count + 1 }, (_, index) =>
    Math.round(index * physicalLength / count) / scale,
  )
}

const runMask = (1 << 21) - 1
const words = new Uint32Array(Uint8Array.fromBase64(data).buffer)
const offsets = new Uint32Array(FRAME_COUNT)

for (let frame = 0, offset = 0; frame < FRAME_COUNT; frame++) {
  offsets[frame] = offset
  offset += words[offset] + 1
}

export function readFrame(frame: number) {
  const slots = new Array<number>(RUN_VIEW_COUNT).fill(0)
  if (frame < 0) return slots

  const offset = offsets[frame]
  const end = offset + words[offset] + 1
  for (let index = offset + 1; index < end; index++) {
    const word = words[index]
    slots[word >>> 21] = (word & runMask) + 1
  }
  return slots
}

export function runBounds(run: number) {
  const packed = run - 1
  return { row: packed >>> 14, first: (packed >>> 7) & 127, end: (packed & 127) + 1 }
}
