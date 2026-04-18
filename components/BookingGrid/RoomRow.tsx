import React, { useMemo } from "react";
import { Booking, BookingStatus } from "@/types";
import { APP_CONFIG } from "@/lib/config";

const { columnWidthPx, totalDays, dateRangeStart } = APP_CONFIG;

interface RoomRowProps {
  rowId: string;
  rowName: string;
  bookings: Booking[];
  onBookingClick: (booking: Booking) => void;
}

const STATUS_COLORS: Record<BookingStatus, string> = {
  confirmed: "#4CAF50",
  pending: "#FF9800",
  in_house: "#2196F3",
  checked_out: "#9E9E9E",
  cancelled: "#F44336",
};

const getBookingStatus = (status: BookingStatus): string => {
  return STATUS_COLORS[status] ?? "#ccc";
};

export function RoomRow({
  rowId,
  rowName,
  bookings,
  onBookingClick,
}: RoomRowProps) {
  console.log("render", rowId);

  const bookingBars = useMemo(() => {
    return bookings.map((b) => {
      const startDay = Math.floor(
        (new Date(b.checkIn).getTime() - new Date(dateRangeStart).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      const endDay = Math.floor(
        (new Date(b.checkOut).getTime() - new Date(dateRangeStart).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      const color = getBookingStatus(b.status);
      return { booking: b, startDay, endDay, color };
    });
  }, [bookings]);

  return (
    <div
      className="room-row"
      style={{
        display: "flex",
        alignItems: "center",
        borderBottom: "1px solid #eee",
      }}
    >
      <div
        style={{
          width: 140,
          minWidth: 140,
          padding: "8px 12px",
          fontWeight: 500,
          fontSize: 13,
          borderRight: "1px solid #eee",
          background: "white",
          position: "sticky",
          left: 0,
          zIndex: 3,
        }}
      >
        {rowName}
      </div>

      <div style={{ position: "relative", height: 40, flex: 1 }}>
        {/* Day cell backgrounds */}
        {Array.from({ length: totalDays }, (_, dayIndex) => (
          <div
            key={dayIndex}
            className="day-cell"
            style={{
              position: "absolute",
              left: dayIndex * columnWidthPx,
              width: columnWidthPx,
              height: 40,
              borderRight: "1px solid #f0f0f0",
              cursor: "default",
            }}
          />
        ))}

        {/* Booking bars */}
        {bookingBars.map(({ booking, startDay, endDay, color }) => {
          const clampedStart = Math.max(0, startDay);
          const left = clampedStart * columnWidthPx;
          const width = (endDay - clampedStart + 1) * columnWidthPx;
          return (
            <div
              key={booking.id}
              title={`${booking.guestName} (${booking.status})`}
              onClick={() => onBookingClick(booking)}
              style={{
                position: "absolute",
                left,
                width: width - 2,
                height: 28,
                top: 6,
                background: color,
                borderRadius: 4,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                paddingLeft: 6,
                fontSize: 11,
                color: "white",
                overflow: "hidden",
                whiteSpace: "nowrap",
                zIndex: 2,
              }}
            >
              {booking.guestName}
            </div>
          );
        })}
      </div>
    </div>
  );
}
