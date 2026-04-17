import { useState, useCallback } from 'react'
import { APP_CONFIG } from '@/lib/config'

const { columnWidthPx, visibleColumns } = APP_CONFIG

interface VisibleRange {
  startIndex: number
  endIndex: number
  offsetPx: number
}

export function useVisibleRange() {
  const [scrollLeft, setScrollLeft] = useState(0)

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollLeft(e.currentTarget.scrollLeft)
  }, [])

  const visibleRange: VisibleRange = {
    startIndex: Math.floor(scrollLeft / columnWidthPx),
    endIndex: Math.floor(scrollLeft / columnWidthPx) + visibleColumns,
    offsetPx: scrollLeft % columnWidthPx,
  }

  return { visibleRange, handleScroll, scrollLeft }
}
