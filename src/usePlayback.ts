import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createAudioPlayer, type AudioPlayer } from 'nitro-audio'
import { FRAME_COUNT } from './frames'

const POSTER_FRAME = 520
const SOURCE_FPS = 30

type Status = 'ready' | 'playing' | 'paused' | 'finished'
const initialMetrics = { frame: 0, refreshFps: null as number | null, skipped: 0, longestGapMs: 0 }
export function usePlayback(showFrame: (frame: number) => void) {
  const audio = useRef<AudioPlayer | null>(null)
  const current = useRef({
    paintedFrame: -1, frame: 0, request: 0, action: 0, playing: false,
    skipped: 0, longestGapMs: 0,
  })
  const [status, setStatus] = useState<Status>('ready')
  const [metrics, setMetrics] = useState(initialMetrics)
  const [error, setError] = useState<string>()

  const publishMetrics = useCallback((refreshFps: number | null = null) => {
    const { frame, skipped, longestGapMs } = current.current
    setMetrics({ frame, refreshFps, skipped, longestGapMs })
  }, [])

  const paint = useCallback((frame: number) => {
    if (frame === current.current.paintedFrame) return
    showFrame(frame)
    current.current.paintedFrame = frame
  }, [showFrame])

  useLayoutEffect(() => {
    const player = createAudioPlayer('bundle:///soundtrack.m4a', { updateInterval: 250 })
    const playback = current.current
    audio.current = player
    paint(Math.min(POSTER_FRAME, FRAME_COUNT - 1))
    const subscription = player.addListener('playbackStatusUpdate', next => {
      if (next.error) {
        setError(next.error)
        playback.action++
        playback.playing = false
        cancelAnimationFrame(playback.request)
        setStatus('paused')
        publishMetrics()
      } else if (playback.playing && next.didJustFinish) {
        playback.playing = false
        cancelAnimationFrame(playback.request)
        playback.skipped += Math.max(0, FRAME_COUNT - 2 - playback.paintedFrame)
        paint(FRAME_COUNT - 1)
        playback.frame = FRAME_COUNT
        publishMetrics()
        setStatus('finished')
      } else if (playback.playing && player.paused) {
        playback.playing = false
        cancelAnimationFrame(playback.request)
        setStatus('paused')
        publishMetrics()
      }
    })
    return () => {
      playback.action++
      playback.playing = false
      cancelAnimationFrame(playback.request)
      subscription.remove()
      audio.current = null
      player.remove()
    }
  }, [paint, publishMetrics])

  async function play(fromStart: boolean) {
    const player = audio.current
    if (!player) return
    const playback = current.current
    const action = ++playback.action
    cancelAnimationFrame(playback.request)
    playback.playing = false
    setError(undefined)
    setStatus('playing')

    try {
      if (fromStart) {
        player.pause()
        paint(0)
        playback.frame = 1
        playback.skipped = 0
        playback.longestGapMs = 0
        publishMetrics()
        await player.seekTo(0)
        if (action !== playback.action) return
      }
      playback.playing = true
      player.play()
    } catch (cause) {
      if (action !== playback.action) return
      playback.playing = false
      setStatus('paused')
      setError(cause instanceof Error ? cause.message : String(cause))
      return
    }

    let sampleStart: number | undefined
    let refreshes = 0
    let lastSubmission: number | undefined

    const tick = (timestamp: number) => {
      if (!playback.playing || action !== playback.action) return
      const frame = Math.min(FRAME_COUNT - 1, Math.floor(player.currentTime * SOURCE_FPS))
      if (frame > playback.paintedFrame) {
        playback.skipped += frame - playback.paintedFrame - 1
        paint(frame)
        playback.frame = frame + 1
        const submission = performance.now()
        if (lastSubmission !== undefined) {
          playback.longestGapMs = Math.max(playback.longestGapMs, Math.round(submission - lastSubmission))
        }
        lastSubmission = submission
      }

      sampleStart ??= timestamp
      const sampleMs = timestamp - sampleStart
      if (sampleMs >= 1000) {
        if (lastSubmission !== undefined && playback.frame < FRAME_COUNT) {
          playback.longestGapMs = Math.max(playback.longestGapMs, Math.round(performance.now() - lastSubmission))
        }
        publishMetrics(Math.round(refreshes * 1000 / sampleMs))
        sampleStart = timestamp
        refreshes = 0
      }
      refreshes++
      playback.request = requestAnimationFrame(tick)
    }

    if (playback.playing && action === playback.action) playback.request = requestAnimationFrame(tick)
  }

  function pause() {
    if (status !== 'playing') return
    const playback = current.current
    playback.action++
    playback.playing = false
    audio.current?.pause()
    cancelAnimationFrame(playback.request)
    setStatus('paused')
    publishMetrics()
  }

  function toggle() {
    if (status === 'playing') pause()
    else void play(status !== 'paused')
  }

  return {
    metrics, status, error, pause,
    toggle, restart: () => { void play(true) },
  }
}
