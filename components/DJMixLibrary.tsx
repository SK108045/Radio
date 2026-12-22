'use client'

import { useMemo, useState } from 'react'
import { Disc3, ExternalLink, Headphones, Play, Radio } from 'lucide-react'
import { useRadio } from '@/context/RadioContext'
import { DJ_MIXES } from '@/lib/djMixes'
import { SHOW_SCHEDULE } from '@/lib/showSchedule'

export default function DJMixLibrary() {
  const { currentShow, currentMix, isManualSelection, isPlaying, selectMix } = useRadio()
  const [activeCategory, setActiveCategory] = useState('All')

  const playableMixes = useMemo(() => DJ_MIXES.filter((mix) => mix.mixcloudPath), [])
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(playableMixes.map((mix) => mix.category)))],
    [playableMixes],
  )
  const visibleMixes = activeCategory === 'All'
    ? playableMixes
    : playableMixes.filter((mix) => mix.category === activeCategory)

  return (
    <main className="min-h-screen bg-background pb-20 pt-20">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#080808] py-16 md:py-24">
        <div className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-primary/10 blur-[110px]" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-orange-600/10 blur-[110px]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-primary">
            <Disc3 size={16} aria-hidden="true" />
            RIENG Mix Room
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-black uppercase tracking-tight text-white sm:text-6xl">
            The right sound.
            <span className="block text-primary">At the right time.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base">
            Hand-picked audio-only DJ mixes for every music programme. Select a mix below or let the Nairobi-time schedule choose what is on air.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-primary/25 bg-primary/10 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-primary">Scheduled now · Nairobi time</p>
              <p className="mt-2 text-lg font-black uppercase text-white">{currentShow.title}</p>
              <p className="mt-1 text-xs text-gray-400">
                {currentMix?.mixcloudPath ? currentMix.title : 'Talk / news programme — no DJ mix assigned'}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-500">Player status</p>
              <p className="mt-2 text-lg font-black uppercase text-white">
                {currentMix?.mixcloudPath
                  ? (isPlaying ? 'Audio playing' : isManualSelection ? 'Manual selection' : 'Following schedule')
                  : 'Music paused for talk'}
              </p>
              <p className="mt-1 text-xs text-gray-400">Audio plays in the compact RIENG player docked on the site.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Curated audio rotation</p>
            <h2 className="mt-2 text-2xl font-black uppercase text-white sm:text-3xl">Choose a category</h2>
          </div>
          <span className="text-xs font-semibold text-gray-500">{visibleMixes.length} mixes available</span>
        </div>

        <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Filter DJ mixes by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
              className={
                'rounded-full border px-4 py-2.5 text-[10px] font-black uppercase tracking-wider transition-colors ' +
                (activeCategory === category
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-white/10 text-gray-400 hover:border-white/30 hover:text-white')
              }
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleMixes.map((mix) => {
            const show = SHOW_SCHEDULE.find((item) => item.title === mix.showTitle)
            const scheduledNow = currentShow.title === mix.showTitle && !isManualSelection
            const selected = currentMix?.id === mix.id

            return (
              <article
                key={mix.id}
                className={
                  'overflow-hidden rounded-2xl border bg-[#101010] transition-colors ' +
                  (selected ? 'border-primary/60' : 'border-white/10 hover:border-white/25')
                }
              >
                <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-[#23160f] via-[#111] to-[#171717]">
                  <div className="absolute -left-8 -top-10 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
                  <Disc3 size={64} strokeWidth={1.2} className="relative text-primary/70" aria-hidden="true" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/70 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-primary">
                    {mix.category}
                  </span>
                  {scheduledNow && (
                    <span className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-white">
                      On schedule now
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/65 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-gray-300">
                    <Headphones size={11} /> Audio only
                  </span>
                </div>

                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{mix.dj} · {mix.publishedLabel}</p>
                  <h3 className="mt-2 line-clamp-2 text-lg font-black leading-snug text-white">{mix.title}</h3>
                  <p className="mt-3 min-h-[60px] text-xs leading-5 text-gray-400">{mix.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-bold uppercase text-gray-300">{mix.showTitle}</p>
                      <p className="mt-1 truncate text-[9px] text-gray-500">{show?.schedule ?? mix.duration} · {mix.duration}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectMix(mix.id)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-white transition-colors hover:bg-orange-600"
                    >
                      {selected ? <Radio size={13} aria-hidden="true" /> : <Play size={13} fill="currentColor" aria-hidden="true" />}
                      {selected ? 'Selected' : 'Select mix'}
                    </button>
                  </div>
                  <a
                    href={mix.mixcloudUrl ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 transition-colors hover:text-white"
                  >
                    <ExternalLink size={12} aria-hidden="true" />
                    Original audio upload
                  </a>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mt-10 rounded-xl border border-white/10 bg-white/[0.025] p-5 text-xs leading-6 text-gray-500">
          The site uses Mixcloud's official, audio-only embedded player. Press Play in the RIENG dock if your browser blocks automatic audio playback. No YouTube video is loaded.
        </div>
      </section>
    </main>
  )
}
