import { SHOW_SCHEDULE } from '@/lib/showSchedule'

export type ShowDetails = { title: string; host: string; image: string }

export function getNairobiClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Nairobi',
    weekday: 'long',
  }).format(date)
  const day = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(weekday)

  return {
    hour: Number(parts.find((part) => part.type === 'hour')?.value ?? 0),
    minute: Number(parts.find((part) => part.type === 'minute')?.value ?? 0),
    day,
  }
}

export function getCurrentShow(_day: number, hour: number, minute = 0): ShowDetails {
  const minuteOfDay = hour * 60 + minute
  const matchesTime = (item: (typeof SHOW_SCHEDULE)[number]) =>
    minuteOfDay >= item.startMinute && minuteOfDay < item.endMinute

  // A day-specific show takes priority over the regular daily slot at the same time.
  const show =
    SHOW_SCHEDULE.find((item) => item.days?.includes(_day) && matchesTime(item)) ??
    SHOW_SCHEDULE.find((item) => !item.days && matchesTime(item))

  if (!show) {
    return { title: 'RIENG', host: 'RIENG', image: '/Rieng_Radio.jpg' }
  }

  return {
    title: show.title,
    host: show.host,
    image: show.image,
  }
}
