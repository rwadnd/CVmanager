import { useLayoutEffect, useState } from 'react'
import { measurePageSizePx } from '../lib/pageSize'
import type { PageSizeId } from '../lib/pageSize'

const PAGE_GAP_PX = 24

export function usePreviewPageScale(
  pageSizeId: PageSizeId,
  pageCount: number,
  zoomLevel: number,
) {
  const initialSize = measurePageSizePx(pageSizeId)
  const [pageWidthPx, setPageWidthPx] = useState(initialSize.width)
  const [pageHeightPx, setPageHeightPx] = useState(initialSize.height)

  useLayoutEffect(() => {
    const pageSize = measurePageSizePx(pageSizeId)
    setPageWidthPx(pageSize.width)
    setPageHeightPx(pageSize.height)
  }, [pageSizeId])

  const gapPx = PAGE_GAP_PX
  const unscaledHeight =
    pageCount > 0 ? pageCount * pageHeightPx + (pageCount - 1) * gapPx : pageHeightPx

  return {
    scale: zoomLevel,
    pageWidthPx,
    pageHeightPx,
    scaledWidth: pageWidthPx * zoomLevel,
    scaledHeight: unscaledHeight * zoomLevel,
  }
}
