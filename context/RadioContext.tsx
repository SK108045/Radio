'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getCurrentShow, getNairobiClock } from '@/lib/getCurrentShow'
import { DJ_MIXES, getMixForShow, type DJMix } from '@/lib/djMixes'

type RadioContextValue = {
  currentShow: { title: string; host: string; image: string }
  currentMix: DJMix | null
  selectMix: (mixId: string) => void
  isManualSelection: boolean
  isPlaying: boolean
  setIsPlaying: (playing: boolean) => void
  pause: () => void
  registerPauseHandler: (handler: (() => void) | null) => void
}

const RadioContext = createContext<RadioContextValue | null>(null)

function getScheduledShow() {
  const { hour, minute } = getNairobiClock()
  return getCurrentShow(0, hour, minute)
}

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const [currentShow, setCurrentShow] = useState({
    title: 'RIENG',
    host: 'RIENG',
    image: '/Rieng_Radio.jpg',
  })
  const [selectedMixId, setSelectedMixId] = useState('')
  const [isManualSelection, setIsManualSelection] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const previousSlot = useRef('')
  const pauseHandlerRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const updateSchedule = () => {
      const nextShow = getScheduledShow()
      setCurrentShow(nextShow)

      if (nextShow.title !== previousSlot.current) {
        previousSlot.current = nextShow.title
        setSelectedMixId(getMixForShow(nextShow.title)?.id ?? '')
        setIsManualSelection(false)
      }
    }

    updateSchedule()
    const interval = window.setInterval(updateSchedule, 10000)
    return () => window.clearInterval(interval)
  }, [])

  const selectMix = useCallback((mixId: string) => {
    const mix = DJ_MIXES.find((item) => item.id === mixId)
    if (!mix?.mixcloudPath) return
    setSelectedMixId(mixId)
    setIsManualSelection(true)
  }, [])

  const pause = useCallback(() => {
    pauseHandlerRef.current?.()
    setIsPlaying(false)
  }, [])

  const registerPauseHandler = useCallback((handler: (() => void) | null) => {
    pauseHandlerRef.current = handler
  }, [])

  const currentMix = DJ_MIXES.find((mix) => mix.id === selectedMixId) ?? null

  return (
    <RadioContext.Provider
      value={{
        currentShow,
        currentMix,
        selectMix,
        isManualSelection,
        isPlaying,
        setIsPlaying,
        pause,
        registerPauseHandler,
      }}
    >
      {children}
    </RadioContext.Provider>
  )
}

export function useRadio() {
  const context = useContext(RadioContext)
  if (!context) throw new Error('useRadio must be used inside <RadioProvider>')
  return context
}
