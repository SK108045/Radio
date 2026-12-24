export const EVENT_TICKET_TIERS = {
  advance: { label: 'Advance', amountKsh: 700, ticketCount: 1, description: 'One entry ticket at the advance rate.' },
  couple: { label: 'Couple Tickets', amountKsh: 1000, ticketCount: 2, description: 'Two separate entry tickets for two guests.' },
  vip: { label: 'VIP', amountKsh: 2500, ticketCount: 1, description: 'One VIP admission ticket.' },
  group_of_5: { label: 'Group of 5', amountKsh: 3000, ticketCount: 5, description: 'Five separate entry tickets for a group.' },
  table_of_5: { label: 'Table of 5', amountKsh: 10000, ticketCount: 5, description: 'A table for five, with a platter included.' },
  payment_test: { label: 'Staff payment test', amountKsh: 3, ticketCount: 1, description: 'One low-value admission to verify the live M-Pesa checkout.' },
} as const;

export type EventTicketType = keyof typeof EVENT_TICKET_TIERS;

export const EVENT_GATE_TIER = {
  label: 'Gate',
  amountKsh: 1300,
  description: 'One entry ticket, purchased at the event gate.',
} as const;
