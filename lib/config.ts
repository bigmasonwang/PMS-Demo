import { AppConfig } from '@/types'

export const APP_CONFIG: AppConfig = {
  dateRangeStart: new Date().toISOString().split('T')[0],
  dateRangeEnd: (() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return d.toISOString().split('T')[0]
  })(),
  columnWidthPx: 48,
  visibleColumnsBuffer: 2,
  bookingHeaderBackground: "#e8f4fc"
}
