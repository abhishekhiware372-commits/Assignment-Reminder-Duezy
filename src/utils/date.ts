export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDaysISO(base: Date, offsetDays: number): string {
  const copy = new Date(base)
  copy.setDate(copy.getDate() + offsetDays)
  return toISODate(copy)
}

export function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':')
  const h = Number(hStr)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${mStr} ${period}`
}

export function isOverdueDate(deadlineDate: string, status: string, todayISO = toISODate(new Date())): boolean {
  if (status === 'completed') return false
  return deadlineDate < todayISO
}

export function isTodayDate(isoDate: string, todayISO = toISODate(new Date())): boolean {
  return isoDate === todayISO
}

export function daysUntil(isoDate: string, todayDate = new Date()): number {
  const todayStart = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate())
  const [y, m, d] = isoDate.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  return Math.round((target.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24))
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatRelativeTimestamp(isoString: string): string {
  const date = new Date(isoString)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.max(1, Math.round(diffMs / 60000))
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.round(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.round(diffHours / 24)
  return `${diffDays}d ago`
}
