import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import DJMixLibrary from '@/components/DJMixLibrary'

export const metadata: Metadata = {
  title: 'DJ Mixes | RIENG',
  description: 'Curated Kenyan and African DJ mixes scheduled by RIENG programme category.',
}

export default function MixesPage() {
  return (
    <>
      <Navbar />
      <DJMixLibrary />
      <Footer />
    </>
  )
}
