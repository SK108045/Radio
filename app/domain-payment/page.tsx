import type { Metadata } from 'next'
import DomainPayment from './payment'

export const metadata: Metadata = {
  title: 'Server cost payment · Rieng',
  description: 'KSh 600 payment towards RIENG Radio server costs through TrueHost.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function DomainPaymentPage() {
  const requestDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date())

  return <DomainPayment requestDate={requestDate} />
}
