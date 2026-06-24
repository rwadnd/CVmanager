export type PageSizeId = 'a4' | 'letter'

export interface PageDimensions {
  id: PageSizeId
  label: string
  widthMm: number
  heightMm: number
  docxWidthTwips: number
  docxHeightTwips: number
}

export const PAGE_SIZES: Record<PageSizeId, PageDimensions> = {
  a4: {
    id: 'a4',
    label: 'A4',
    widthMm: 210,
    heightMm: 297,
    docxWidthTwips: 11906,
    docxHeightTwips: 16838,
  },
  letter: {
    id: 'letter',
    label: 'Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    docxWidthTwips: 12240,
    docxHeightTwips: 15840,
  },
}

export interface PageSizePx {
  width: number
  height: number
}

/** @deprecated Use PAGE_SIZES.a4.widthMm */
export const A4_WIDTH_MM = PAGE_SIZES.a4.widthMm
/** @deprecated Use PAGE_SIZES.a4.heightMm */
export const A4_HEIGHT_MM = PAGE_SIZES.a4.heightMm

export function getPageDimensions(pageSize: PageSizeId): PageDimensions {
  return PAGE_SIZES[pageSize]
}

export function measurePageMarginPaddingPx(settings: {
  pageMargins: { top: number; bottom: number; left: number; right: number }
}): { top: number; bottom: number; left: number; right: number } {
  if (typeof document === 'undefined') {
    return { top: 0, bottom: 0, left: 0, right: 0 }
  }

  const probe = document.createElement('div')
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'
  probe.style.paddingTop = `${settings.pageMargins.top}cm`
  probe.style.paddingBottom = `${settings.pageMargins.bottom}cm`
  probe.style.paddingLeft = `${settings.pageMargins.left}cm`
  probe.style.paddingRight = `${settings.pageMargins.right}cm`
  document.body.appendChild(probe)

  const style = window.getComputedStyle(probe)
  const margins = {
    top: Number.parseFloat(style.paddingTop) || 0,
    bottom: Number.parseFloat(style.paddingBottom) || 0,
    left: Number.parseFloat(style.paddingLeft) || 0,
    right: Number.parseFloat(style.paddingRight) || 0,
  }

  document.body.removeChild(probe)
  return margins
}

export function measurePageSizePx(pageSize: PageSizeId = 'a4'): PageSizePx {
  const { widthMm, heightMm } = getPageDimensions(pageSize)

  if (typeof document === 'undefined') {
    return {
      width: Math.round((widthMm / 25.4) * 96),
      height: Math.round((heightMm / 25.4) * 96),
    }
  }

  const probe = document.createElement('div')
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'
  probe.style.width = `${widthMm}mm`
  probe.style.height = `${heightMm}mm`
  document.body.appendChild(probe)

  const size = {
    width: probe.offsetWidth,
    height: probe.offsetHeight,
  }

  document.body.removeChild(probe)
  return size
}

/** @deprecated Use measurePageSizePx('a4') */
export function measureA4SizePx(): PageSizePx {
  return measurePageSizePx('a4')
}

export function fitPreviewScale(
  pageSize: PageSizePx,
  availableWidth: number,
  availableHeight: number,
): number {
  if (pageSize.width <= 0 || pageSize.height <= 0) {
    return 1
  }

  const widthScale = availableWidth / pageSize.width
  const heightScale = availableHeight / pageSize.height
  const scale = Math.min(widthScale, heightScale, 1)

  return Math.max(0.4, scale)
}

export const PREVIEW_ZOOM_MIN = 0.4
export const PREVIEW_ZOOM_MAX = 2
export const PREVIEW_ZOOM_STEP = 0.1

export function clampPreviewZoom(zoom: number): number {
  return Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, zoom))
}
