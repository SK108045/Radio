import { SHOW_SCHEDULE } from '@/lib/showSchedule'

export type ShowDetails = { title: string; host: string; image: string }

export function getNairobiClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  return {
    hour: Number(parts.find((part) => part.type === 'hour')?.value ?? 0),
    minute: Number(parts.find((part) => part.type === 'minute')?.value ?? 0),
  }
}

export function getCurrentShow(_day: number, hour: number, minute = 0): ShowDetails {
  const minuteOfDay = hour * 60 + minute
  const show = SHOW_SCHEDULE.find(
    (item) => minuteOfDay >= item.startMinute && minuteOfDay < item.endMinute,
  )

  if (!show) {
    return { title: 'RIENG', host: 'RIENG', image: '/Rieng_Radio.jpg' }
  }

  return {
    title: show.title,
    host: show.host,
    image: show.image,
  }
}
