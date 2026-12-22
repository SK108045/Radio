'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from '@/components/FallbackImage'
import { Pause, Play, Radio, ChevronDown, ChevronUp } from 'lucide-react'
import { useRadio } from '@/context/RadioContext'
import { SHOW_SCHEDULE } from '@/lib/showSchedule'
import { hasCatfishAd } from '@/lib/catfish'

type MixcloudEvent = {
  on: (handler: () => void) => void
  off: (handler: () => void) => void
}

type MixcloudWidget = {
  ready: Promise<void>
  play: () => Promise<unknown>
  pause: () => Promise<unknown>
  seek: (seconds: number) => Promise<boolean>
  getIsPaused: () => Promise<boolean>
  events: {
    play: MixcloudEvent
    pause: MixcloudEvent
    ended: MixcloudEvent
    error: MixcloudEvent
  }
}

type MixcloudApi = {
  PlayerWidget: (iframe: HTMLIFrameElement) => MixcloudWidget
}

declare global {
  interface Window {
    Mixcloud?: MixcloudApi
  }
}

let mixcloudApiPromise: Promise<MixcloudApi> | null = null

function loadMixcloudApi(): Promise<MixcloudApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Mixcloud player is only available in the browser.'))
  }
  if (window.Mixcloud?.PlayerWidget) return Promise.resolve(window.Mixcloud)

  if (!mixcloudApiPromise) {
    mixcloudApiPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://widget.mixcloud.com/media/js/widgetApi.js"]',
      )

      const handleLoad = () => {
        if (window.Mixcloud?.PlayerWidget) resolve(window.Mixcloud)
        else {
          mixcloudApiPromise = null
          reject(new Error('Mixcloud player API did not initialise.'))
        }
      }

      if (existing) {
        existing.addEventListener('load', handleLoad, { once: true })
        if (window.Mixcloud?.PlayerWidget) resolve(window.Mixcloud)
        return
      }

      const script = document.createElement('script')
      script.src = 'https://widget.mixcloud.com/media/js/widgetApi.js'
      script.async = true
      script.addEventListener('load', handleLoad, { once: true })
      script.addEventListener('error', () => {
        mixcloudApiPromise = null
        reject(new Error('Could not load the Mixcloud player API.'))
      }, { once: true })
      document.head.appendChild(script)
    })
  }

  return mixcloudApiPromise
}

// Use player-widget.mixcloud.com directly rather than www.mixcloud.com so the
// iframe does not cross-origin redirect and lose its delegated autoplay policy,
// and matches widgetApi.js's target postMessage origin.
function getAudioWidgetUrl(path: string) {
  const query = new URLSearchParams({
    hide_cover: '1',
    mini: '1',
    feed: path,
    light: '0',
  })
  return `https://player-widget.mixcloud.com/widget/iframe/?${query.toString()}`
}

export default function FloatingRadioBar() {
  const pathname = usePathname()
  const {
    isPlaying,
    setIsPlaying,
    currentShow,
    currentMix,
    isManualSelection,
    registerPauseHandler,
  } = useRadio()

  const [isCollapsed, setIsCollapsed] = useState(false)
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const [playerError, setPlayerError] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const widgetRef = useRef<MixcloudWidget | null>(null)
  const currentMixRef = useRef(currentMix)
  const isPlayingRef = useRef(isPlaying)
  const hasInteractedRef = useRef(false)
  const userPausedRef = useRef(false)
  const pendingPlayRef = useRef(false)

  const excludedRoute =
    pathname === '/bob' ||
    pathname === '/domain-payment' ||
    pathname === '/payment-test'

  useEffect(() => {
    currentMixRef.current = currentMix
  }, [currentMix])

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  // Reset iframe readiness when the active mix or route changes.
  useEffect(() => {
    setIframeLoaded(false)
    setPlayerReady(false)
    setPlayerError(false)
    setIsPlaying(false)
    if (isManualSelection) {
      userPausedRef.current = false
      pendingPlayRef.current = true
    }
  }, [currentMix?.mixcloudPath, excludedRoute, isManualSelection, setIsPlaying])

  // Browsers may block sound-on autoplay on a first visit. Retry playback on
  // the first ordinary interaction anywhere outside the player controls,
  // unless the listener already paused or playback has started.
  useEffect(() => {
    const activateAudio = (event: Event) => {
      hasInteractedRef.current = true
      const target = event.target
      if (target instanceof Element && target.closest('[data-radio-control]')) {
        return
      }
      if (userPausedRef.current || isPlayingRef.current) {
        return
      }
      if (widgetRef.current) {
        void widgetRef.current.play().catch(() => undefined)
      } else {
        pendingPlayRef.current = true
      }
    }

    window.addEventListener('pointerdown', activateAudio, true)
    window.addEventListener('keydown', activateAudio, true)

    return () => {
      window.removeEventListener('pointerdown', activateAudio, true)
      window.removeEventListener('keydown', activateAudio, true)
    }
  }, [])

  // Initialise the Mixcloud Widget API only after the iframe has loaded
  // player-widget.mixcloud.com so postMessage targetOrigin matches cleanly.
  useEffect(() => {
    if (excludedRoute || !currentMix?.mixcloudPath || !iframeLoaded) {
      if (excludedRoute || !currentMix?.mixcloudPath) {
        registerPauseHandler(null)
      }
      return
    }

    let disposed = false
    let activeWidget: MixcloudWidget | null = null
    let detachEvents: (() => void) | null = null
    const activePath = currentMix.mixcloudPath

    loadMixcloudApi()
      .then((api) => {
        if (disposed || !iframeRef.current) return

        const widget = api.PlayerWidget(iframeRef.current)
        activeWidget = widget

        const onPlay = () => {
          if (!disposed) {
            isPlayingRef.current = true
            pendingPlayRef.current = false
            setIsPlaying(true)
          }
        }
        const onPause = () => {
          if (!disposed) {
            isPlayingRef.current = false
            setIsPlaying(false)
          }
        }
        const onEnded = () => {
          if (disposed || currentMixRef.current?.mixcloudPath !== activePath) return
          if (userPausedRef.current) return
          void widget.seek(0).then(() => widget.play()).catch(() => setIsPlaying(false))
        }
        const onError = () => {
          if (!disposed) {
            isPlayingRef.current = false
            setPlayerError(true)
            setIsPlaying(false)
          }
        }

        void widget.ready.then(async () => {
          if (disposed) return

          widget.events.play.on(onPlay)
          widget.events.pause.on(onPause)
          widget.events.ended.on(onEnded)
          widget.events.error.on(onError)
          detachEvents = () => {
            widget.events.play.off(onPlay)
            widget.events.pause.off(onPause)
            widget.events.ended.off(onEnded)
            widget.events.error.off(onError)
          }

          widgetRef.current = widget
          setPlayerReady(true)
          registerPauseHandler(() => {
            userPausedRef.current = true
            pendingPlayRef.current = false
            void widget.pause().catch(() => setIsPlaying(false))
          })

          // Attempt playback if the visitor hasn't explicitly paused.
          if (!userPausedRef.current || pendingPlayRef.current) {
            pendingPlayRef.current = false
            await widget.play().catch(() => undefined)
          }

          const paused = await widget.getIsPaused().catch(() => true)
          if (!disposed) {
            isPlayingRef.current = !paused
            setIsPlaying(!paused)
          }
        }).catch(() => {
          if (!disposed) setPlayerError(true)
        })
      })
      .catch(() => {
        if (!disposed) setPlayerError(true)
      })

    return () => {
      disposed = true
      detachEvents?.()
      registerPauseHandler(null)
      if (activeWidget) void activeWidget.pause().catch(() => undefined)
      if (widgetRef.current === activeWidget) widgetRef.current = null
    }
  }, [currentMix?.mixcloudPath, excludedRoute, iframeLoaded, registerPauseHandler, setIsPlaying])

  const togglePlayback = () => {
    hasInteractedRef.current = true
    const widget = widgetRef.current
    if (!widget) {
      userPausedRef.current = false
      pendingPlayRef.current = true
      return
    }

    if (isPlayingRef.current) {
      userPausedRef.current = true
      pendingPlayRef.current = false
      void widget.pause().catch(() => setIsPlaying(false))
    } else {
      userPausedRef.current = false
      pendingPlayRef.current = false
      void widget.play().catch(() => setIsPlaying(false))
    }
  }

  if (excludedRoute) return null

  const scheduledShow = SHOW_SCHEDULE.find((show) => show.title === currentShow.title)
  const hasMix = Boolean(currentMix?.mixcloudPath)

  return (
    <>
      {hasMix && (
        <iframe
          key={currentMix?.mixcloudPath}
          ref={iframeRef}
          title="RIENG audio transport"
          src={getAudioWidgetUrl(currentMix!.mixcloudPath!)}
          width="360"
          height="60"
          frameBorder="0"
          allow="autoplay; encrypted-media; fullscreen; idle-detection; speaker-selection; web-share"
          loading="eager"
          aria-hidden="true"
          tabIndex={-1}
          onLoad={() => setIframeLoaded(true)}
          className="fixed bottom-0 right-0 -z-10 h-[60px] w-[360px] opacity-0 pointer-events-none"
        />
      )}

      <aside
        className={
          'fixed right-5 z-50 pointer-events-auto overflow-hidden rounded-2xl border border-white/10 bg-[#080808]/[0.97] shadow-[0_15px_40px_rgba(0,0,0,0.85)] backdrop-blur-2xl transition-all ' +
          (hasCatfishAd(pathname) ? 'bottom-28 sm:bottom-32 ' : 'bottom-5 ') +
          (isCollapsed ? 'w-[min(94vw,360px)]' : 'w-[min(96vw,460px)]')
        }
      >
        <div className="h-0.5 w-full bg-gradient-to-r from-primary via-orange-500 to-red-500" />

        <div className="flex items-center gap-3 px-3 py-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/10">
            <Image
              src={currentShow.image || '/Rieng_Radio.jpg'}
              alt={currentShow.title}
              fill
              className="object-cover"
            />
            {isPlaying && <div className="absolute inset-0 bg-primary/20 animate-pulse" />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex items-center gap-1.5">
              <Radio size={11} aria-hidden="true" className="text-primary" />
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-primary">
                {playerError
                  ? 'RIENG · Connection error'
                  : isPlaying
                    ? 'RIENG · Playing'
                    : hasMix && !playerReady
                      ? 'RIENG · Loading audio'
                      : 'RIENG · Audio player'}
              </span>
            </div>
            <p className="truncate text-xs font-black uppercase tracking-tight text-white">{currentShow.title}</p>
            <p className="truncate text-[10px] font-semibold text-gray-400">
              {hasMix ? currentMix?.title : 'Politriks & Newsment · Talk / current affairs'}
            </p>
            {!isCollapsed && (
              <p className="mt-0.5 truncate text-[9px] text-gray-500">
                {playerError
                  ? 'Audio connection failed. Refresh to retry.'
                  : hasMix
                    ? `${currentMix?.dj ?? 'RIENG'} · ${scheduledShow?.schedule ?? 'Selected mix'} · ${isManualSelection ? 'Manual pick' : 'Schedule'}`
                    : 'Music is paused for this programme.'}
              </p>
            )}
          </div>

          {hasMix && (
            <button
              type="button"
              data-radio-control="true"
              onClick={togglePlayback}
              disabled={playerError}
              className={
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ' +
                (isPlaying ? 'bg-primary text-white' : 'bg-white text-black hover:bg-primary hover:text-white')
              }
              title={isPlaying ? 'Pause audio' : 'Play audio'}
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
            >
              {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            </button>
          )}

          <button
            type="button"
            data-radio-control="true"
            onClick={() => setIsCollapsed((value) => !value)}
            className="flex h-8 w-7 shrink-0 items-center justify-center text-white/50 transition-colors hover:text-white"
            title={isCollapsed ? 'Expand RIENG player' : 'Minimise RIENG player'}
            aria-label={isCollapsed ? 'Expand RIENG player' : 'Minimise RIENG player'}
          >
            {isCollapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
        </div>
      </aside>
    </>
  )
}
