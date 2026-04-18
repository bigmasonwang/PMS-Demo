import React, { useMemo } from 'react'
import { Booking, RoomUnit } from '@/types'
import { RoomRow } from './RoomRow'
import { APP_CONFIG } from "@/lib/config";

const { columnWidthPx, totalDays, bookingHeaderBackground, dateRangeStart } = APP_CONFIG

interface BookingGridProps {
  roomUnits: RoomUnit[]
  bookings: Booking[]
  onBookingClick: (booking: Booking) => void
}

const dayLabels = Array.from({ length: totalDays }, (_, i) => {
  const d = new Date(dateRangeStart)
  d.setDate(d.getDate() + i)
  return `${d.getMonth() + 1}/${d.getDate()}`
})

const EMPTY_BOOKINGS: Booking[] = []

export const BookingGrid = React.memo(function BookingGrid({ roomUnits, bookings, onBookingClick }: BookingGridProps) {
  const bookingsByRoom = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const b of bookings) {
      const arr = map.get(b.roomUnit.roomId)
      if (arr) {
        arr.push(b)
      } else {
        map.set(b.roomUnit.roomId, [b])
      }
    }
    return map
  }, [bookings])

  return (
    <div style={{ flex: 1, overflow: 'auto' }}>
      <div style={{ minWidth: totalDays * columnWidthPx + 140 }}>
        {/* Header row */}
        <div style={{ display: 'flex', borderBottom: '2px solid #ddd', background: '#fafafa', position: 'sticky', top: 0, zIndex: 4 }}>
          <div style={{ width: 140, minWidth: 140, padding: '8px 12px', fontWeight: 600, fontSize: 13, borderRight: '1px solid #eee', background: bookingHeaderBackground, position: 'sticky', left: 0, zIndex: 5 }}>
            Room
          </div>
          {dayLabels.map((label, dayIndex) => (
            <div
              key={dayIndex}
              style={{
                width: columnWidthPx,
                minWidth: columnWidthPx,
                padding: '8px 4px',
                fontSize: 11,
                textAlign: 'center',
                borderRight: '1px solid #eee',
                color: '#666',
                background: bookingHeaderBackground,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Grid body */}
        {roomUnits.map(room => (
          <RoomRow
            key={room.id}
            rowName={room.name}
            bookings={bookingsByRoom.get(room.id) ?? EMPTY_BOOKINGS}
            onBookingClick={onBookingClick}
          />
        ))}
      </div>
    </div>
  )
})
