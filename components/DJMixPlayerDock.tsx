'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Radio, Volume2 } from 'lucide-react'
import { useRadio } from '@/context/RadioContext'
import { DJ_MIXES } from '@/lib/djMixes'
import { SHOW_SCHEDULE } from '@/lib/showSchedule'

type YouTubePlayer = {
  cueVideoById: (videoId: string) => void
  loadVideoById: (videoId: string) => void
  pauseVideo: () => void
  stopVideo: () => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  playVideo: () => void
  mute: () => void
  unMute: () => void
  setVolume: (volume: number) => void
  getPlayerState: () => number
  getIframe: () => HTMLIFrameElement
  destroy: () => void
}

type YouTubeEvent = {
  target: YouTubePlayer
  data?: number
}

type YouTubeApi = {
  Player: new (elementId: string, options: Record<string, unknown>) => YouTubePlayer
  PlayerState: {
    ENDED: number
    PLAYING: number
    PAUSED: number
  }
}

declare global {
  interface Window {
    YT?: YouTubeApi
    onYouTubeIframeAPIReady?: () => void
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | null = null

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube player is only available in the browser.'))
  }

  if (window.YT?.Player) return Promise.resolve(window.YT)

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve, reject) => {
      const previousCallback = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        previousCallback?.()
        if (window.YT?.Player) resolve(window.YT)
        else reject(new Error('YouTube IFrame API did not initialise.'))
      }

      let script = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true
        script.onerror = () => {
          youtubeApiPromise = null
          reject(new Error('Could not load the YouTube IFrame API.'))
        }
        document.head.appendChild(script)
      }
    })
  }

  return youtubeApiPromise
}

export default function DJMixPlayerDock() {
  const pathname = usePathname()
  const excludedRoute = pathname === '/bob' || pathname === '/domain-payment' || pathname === '/payment-test' || pathname === '/account-suspended'
  const { currentShow, currentMix, isManualSelection, isPlaying, setIsPlaying, registerPauseHandler } = useRadio()
  const playerRef = useRef<YouTubePlayer | null>(null)
  const hasStartedRef = useRef(false)
  const pauseForScheduleRef = useRef(false)
  const lastMixIdRef = useRef<string | null>(null)
  const currentMixRef = useRef(currentMix)
  const mutedByPolicyRef = useRef(false)
  const userInteractedRef = useRef(false)
  const [playerReady, setPlayerReady] = useState(false)
  const [playerError, setPlayerError] = useState(false)
  const [mutedAutoplay, setMutedAutoplay] = useState(false)

  const enableSound = useCallback(() => {
    userInteractedRef.current = true
    const player = playerRef.current
    if (!player) return

    player.unMute()
    player.setVolume(100)
    player.playVideo()
    mutedByPolicyRef.current = false
    setMutedAutoplay(false)
  }, [])

  useEffect(() => {
    const handleUserGesture = () => {
      if (userInteractedRef.current || !playerRef.current || !currentMixRef.current?.youtubeId) return
      enableSound()
    }

    // The first tap/click anywhere on the page unlocks audio after muted autoplay.
    window.addEventListener('pointerdown', handleUserGesture, true)
    window.addEventListener('keydown', handleUserGesture, true)

    return () => {
      window.removeEventListener('pointerdown', handleUserGesture, true)
      window.removeEventListener('keydown', handleUserGesture, true)
    }
  }, [enableSound])

  useEffect(() => {
    currentMixRef.current = currentMix
  }, [currentMix])

  useEffect(() => {
    if (excludedRoute) {
      hasStartedRef.current = false
      mutedByPolicyRef.current = false
      setPlayerReady(false)
      setPlayerError(false)
      setMutedAutoplay(false)
      setIsPlaying(false)
      return
    }

    let disposed = false
    setPlayerReady(false)
    setPlayerError(false)
    lastMixIdRef.current = null
    mutedByPolicyRef.current = false
    setMutedAutoplay(false)

    loadYouTubeApi()
      .then((api) => {
        if (disposed) return

        const firstPlayableMix = DJ_MIXES.find((mix) => mix.youtubeId)
        const initialVideoId = currentMixRef.current?.youtubeId ?? firstPlayableMix?.youtubeId

        playerRef.current = new api.Player('rieng-youtube-player', {
          width: '480',
          height: '270',
          videoId: initialVideoId ?? undefined,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: YouTubeEvent) => {
              if (disposed) return
              const iframe = event.target.getIframe()
              iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
              iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; web-share')
              iframe.style.width = '100%'
              iframe.style.height = '100%'
              iframe.style.display = 'block'
              setPlayerReady(true)
              setPlayerError(false)

              const mix = currentMixRef.current
              if (mix?.youtubeId) {
                lastMixIdRef.current = mix.id
                // autoplay=1 starts the initial upload; loadVideoById starts a changed slot.
                if (mix.youtubeId !== initialVideoId) event.target.loadVideoById(mix.youtubeId)
              } else {
                lastMixIdRef.current = mix?.id ?? null
                event.target.stopVideo()
              }
            },
            onAutoplayBlocked: (event: YouTubeEvent) => {
              if (disposed || mutedByPolicyRef.current) return
              // A visitor gesture may have already started sound-on playback successfully.
              if (userInteractedRef.current && event.target.getPlayerState() === api.PlayerState.PLAYING) return

              // Browsers permit muted autoplay even when audible autoplay is blocked.
              mutedByPolicyRef.current = true
              setMutedAutoplay(true)
              event.target.mute()
              event.target.setVolume(100)
              event.target.playVideo()
            },
            onError: () => {
              if (disposed) return
              setPlayerError(true)
              setIsPlaying(false)
            },
            onStateChange: (event: YouTubeEvent) => {
              if (disposed) return

              if (event.data === api.PlayerState.PLAYING) {
                hasStartedRef.current = true
                setIsPlaying(true)
              } else if (event.data === api.PlayerState.PAUSED) {
                setIsPlaying(false)
                if (!pauseForScheduleRef.current) hasStartedRef.current = false
                pauseForScheduleRef.current = false
              } else if (event.data === api.PlayerState.ENDED) {
                const activeMix = currentMixRef.current
                if (hasStartedRef.current && activeMix?.youtubeId) {
                  // Keep the scheduled selection playing until the programme changes.
                  event.target.seekTo(0, true)
                  event.target.playVideo()
                } else {
                  setIsPlaying(false)
                }
              }
            },
          },
        })
      })
      .catch(() => {
        if (!disposed) {
          setPlayerReady(false)
          setPlayerError(true)
        }
      })

    return () => {
      disposed = true
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [excludedRoute, setIsPlaying])

  useEffect(() => {
    if (excludedRoute || !playerReady || !playerRef.current) return

    const player = playerRef.current
    const mix = currentMix

    if (!mix?.youtubeId) {
      lastMixIdRef.current = mix?.id ?? null
      if (player.getPlayerState() === 1) {
        // Preserve the user's previous Play action so music can resume in the next slot.
        pauseForScheduleRef.current = true
        player.pauseVideo()
      } else {
        player.stopVideo()
        setIsPlaying(false)
      }
      return
    }

    if (lastMixIdRef.current === mix.id) return

    lastMixIdRef.current = mix.id
    setPlayerError(false)
    // loadVideoById plays immediately; cueVideoById only queues and waits for a Play press.
    player.loadVideoById(mix.youtubeId)
  }, [currentMix?.id, excludedRoute, playerReady, setIsPlaying])

  useEffect(() => {
    if (excludedRoute || !playerReady || !playerRef.current) {
      registerPauseHandler(null)
      return
    }

    registerPauseHandler(() => {
      playerRef.current?.pauseVideo()
    })

    return () => registerPauseHandler(null)
  }, [excludedRoute, playerReady, registerPauseHandler])

  const scheduledShow = SHOW_SCHEDULE.find((show) => show.title === currentShow.title)
  const talkSlot = !currentMix?.youtubeId

  if (excludedRoute) return null

  return (
    <aside className="fixed bottom-3 right-3 z-[70] w-[min(96vw,480px)] overflow-hidden rounded-2xl border border-white/15 bg-[#080808]/[0.98] shadow-[0_18px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:bottom-5 sm:right-5">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-primary">
            <Radio size={12} aria-hidden="true" />
            {isPlaying ? (mutedAutoplay ? 'RIENG · Playing muted' : 'RIENG · Playing') : 'RIENG · Starting'}
          </div>
          <p className="mt-1 truncate text-xs font-black uppercase text-white">{currentShow.title}</p>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
          EAT · {isManualSelection ? 'Manual pick' : 'Schedule'}
        </span>
      </div>

      <div className="h-[270px] w-full bg-black">
        <div id="rieng-youtube-player" className="h-full w-full" />
      </div>

      <div className="flex items-center justify-between gap-3 px-3 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold text-white">
            {talkSlot ? 'Politriks & Newsment · Talk / current affairs' : (currentMix?.title ?? 'DJ mix unavailable')}
          </p>
          <p className="mt-0.5 truncate text-[9px] text-gray-500">
            {talkSlot
              ? 'Music is paused for this programme.'
              : (currentMix?.dj ?? 'RIENG') + (scheduledShow ? ' · ' + scheduledShow.schedule : '')}
          </p>
          {playerError && !talkSlot && (
            <p className="mt-1 text-[9px] text-amber-300">
              YouTube could not play this upload here. <a href={currentMix.youtubeUrl ?? '/mixes'} target="_blank" rel="noopener noreferrer" className="underline">Open on YouTube</a>
            </p>
          )}
          {!playerReady && !playerError && !talkSlot && (
            <p className="mt-1 text-[9px] text-gray-500">Connecting to YouTube…</p>
          )}
          {mutedAutoplay && !talkSlot && (
            <p className="mt-1 text-[9px] text-amber-300">Autoplay started muted. Tap anywhere for sound.</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {mutedAutoplay && !talkSlot && (
            <button
              type="button"
              onClick={enableSound}
              className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300 hover:text-amber-100"
            >
              <Volume2 size={12} aria-hidden="true" />
              Sound
            </button>
          )}
          <Link href="/mixes" className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-primary hover:text-orange-200">
            Mixes <ArrowUpRight size={12} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <p className="border-t border-white/5 px-3 py-1.5 text-[9px] leading-4 text-gray-600">
        Mixes start automatically. If your browser blocks sound, they start muted until your first tap or click. The player follows the RIENG schedule while this site stays open.
      </p>
    </aside>
  )
}
