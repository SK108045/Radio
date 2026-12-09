export const SERVER_COST_QUOTE = {
  service: 'RIENG Radio server',
  provider: 'TrueHost',
  amount: 600,
  currency: 'KES',
  description: 'RIENG Radio server costs',
} as const

export const PAYMENT_TEST_AMOUNT = 1
export type PaymentPurpose = 'domain' | 'test'
export function paymentAmount(purpose: PaymentPurpose) {
  return purpose === 'test' ? PAYMENT_TEST_AMOUNT : SERVER_COST_QUOTE.amount
}

export type DomainPaymentStatus = 'unpaid' | 'pending' | 'uncertain' | 'failed' | 'paid'
export type DomainPaymentSummary = {
  status: DomainPaymentStatus
  amount: number
  reference: string | null
  receipt: string | null
  phoneLast4: string | null
  note: string
}
