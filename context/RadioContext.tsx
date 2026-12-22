'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getCurrentShow } from '@/lib/getCurrentShow'
import { DJMix, getMixForShow } from '@/lib/djMixes'

type RadioContextValue = {
  currentShow: { title: string; host: string; image: string }
  currentMix: DJMix | null
  selectMix: (mixId: string) => void
  isManualSelection: boolean
  isPlaying: boolean
  setIsPlaying: (playing: boolean) => void
}

const RadioContext = createContext<RadioContextValue | null>(null)

function getNairobiClock() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())

  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0)
  return { hour, minute }
}

function getScheduledShow() {
  const { hour, minute } = getNairobiClock()
  return getCurrentShow(0, hour, minute)
}

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const initialShow = getScheduledShow()
  const [currentShow, setCurrentShow] = useState(initialShow)
  const [selectedMixId, setSelectedMixId] = useState(getMixForShow(initialShow.title)?.id ?? '')
  const [isManualSelection, setIsManualSelection] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const previousSlot = useRef(initialShow.title)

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
    const mix = getMixForShowById(mixId)
    if (!mix?.youtubeId) return
    setSelectedMixId(mixId)
    setIsManualSelection(true)
  }, [])

  const currentMix = getMixForShowById(selectedMixId)

  return (
    <RadioContext.Provider
      value={{
        currentShow,
        currentMix,
        selectMix,
        isManualSelection,
        isPlaying,
        setIsPlaying,
      }}
    >
      {children}
    </RadioContext.Provider>
  )
}

function getMixForShowById(mixId: string) {
  const { DJ_MIXES } = require('@/lib/djMixes') as typeof import('@/lib/djMixes')
  return DJ_MIXES.find((mix) => mix.id === mixId) ?? null
}

export function useRadio() {
  const context = useContext(RadioContext)
  if (!context) throw new Error('useRadio must be used inside <RadioProvider>')
  return context
}
