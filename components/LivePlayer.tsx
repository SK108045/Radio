'use client'

import Link from 'next/link'
import { ArrowUpRight, Headphones, Radio } from 'lucide-react'
import { useRadio } from '@/context/RadioContext'

export default function LivePlayer() {
  const { currentShow, currentMix, isManualSelection, isPlaying } = useRadio()

  return (
    <section id="live-player" className="relative z-20 border-b border-white/10 bg-background py-12 md:py-16 scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden border-y border-white/10 bg-[#101010] p-6 md:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-primary/10 blur-[100px]" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-primary">
                <Radio size={14} aria-hidden="true" />
                {isPlaying ? 'Playing on RIENG' : 'RIENG Mix Room'}
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-gray-500">Scheduled now · {currentShow.host}</p>
              <h2 className="text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">{currentShow.title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
                {currentMix?.youtubeId
                  ? currentMix.title + ' — ' + currentMix.dj + (isManualSelection ? ' · Manual selection' : ' · Scheduled mix')
                  : 'This is a talk and news slot. No DJ mix is assigned during this programme.'}
              </p>
              <p className="mt-3 text-xs text-gray-500">The schedule follows Nairobi time (EAT). DJ mixes attempt to start as soon as the site loads. If your browser blocks sound, tap or click once to enable audio.</p>
            </div>
            <Link href="/mixes" className="inline-flex w-max items-center gap-3 rounded-full bg-primary px-6 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-orange-600">
              <Headphones size={18} aria-hidden="true" />
              Browse DJ mixes
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
