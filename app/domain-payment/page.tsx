import type { Metadata } from 'next'
import SuspendedAccountNotice from './payment'

export const metadata: Metadata = {
  title: 'Account suspended · RIENG Radio',
  description: 'RIENG Radio server hosting has been suspended because the TrueHost server payment is outstanding.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function SuspendedAccountPage() {
  const requestDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date())

  return <SuspendedAccountNotice requestDate={requestDate} />
}
