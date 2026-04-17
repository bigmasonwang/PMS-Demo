import { AppConfig } from '@/types'

const TOTAL_DAYS = 30

export const APP_CONFIG: AppConfig = {
  dateRangeStart: new Date().toISOString().split('T')[0],
  dateRangeEnd: (() => {
    const d = new Date()
    d.setDate(d.getDate() + TOTAL_DAYS)
    return d.toISOString().split('T')[0]
  })(),
  totalDays: TOTAL_DAYS,
  columnWidthPx: 48,
  visibleColumns: 14,
  bookingHeaderBackground: "#e8f4fc"
}
