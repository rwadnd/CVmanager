import type { CvSettings } from '../types/settings'
import { measurePageMarginPaddingPx } from './pageSize'

/** Usable vertical space inside page margins (matches the rendered preview page). */
export function getPageContentHeightPx(settings: CvSettings, pageHeightPx: number): number {
  const { top, bottom } = measurePageMarginPaddingPx(settings)
  return Math.max(1, pageHeightPx - top - bottom)
}

export function measureUnitBlockHeights(elements: HTMLElement[]): number[] {
  if (elements.length === 0) {
    return []
  }

  const rects = elements.map((element) => element.getBoundingClientRect())

  return elements.map((element, index) => {
    if (index < elements.length - 1) {
      const delta = rects[index + 1].top - rects[index].top
      if (delta > 0.5) {
        return delta
      }
    }

    const height = rects[index].height
    if (height > 0.5) {
      return height
    }

    return element.offsetHeight
  })
}

export function paginateElementIndices(
  elements: HTMLElement[],
  maxContentHeightPx: number,
): number[][] {
  if (elements.length === 0) {
    return [[]]
  }

  const blockHeights = measureUnitBlockHeights(elements)
  const groups: number[][] = [[]]
  let currentHeight = 0

  blockHeights.forEach((height, index) => {
    const nextHeight = index < blockHeights.length - 1 ? blockHeights[index + 1] : 0
    const keepWithNext = elements[index].dataset.keepWithNext === 'true'

    // Keep section/entry headers with the following block (matches Word keepNext).
    if (
      keepWithNext &&
      nextHeight > 0 &&
      currentHeight > 0 &&
      groups[groups.length - 1].length > 0 &&
      currentHeight + height <= maxContentHeightPx &&
      currentHeight + height + nextHeight > maxContentHeightPx
    ) {
      groups.push([])
      currentHeight = 0
    }

    if (currentHeight + height > maxContentHeightPx && groups[groups.length - 1].length > 0) {
      groups.push([])
      currentHeight = 0
    }

    groups[groups.length - 1].push(index)
    currentHeight += height
  })

  return groups
}
