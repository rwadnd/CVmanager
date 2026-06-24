import type { CvSettings } from '../types/settings'
import { getPageDimensions } from './pageSize'

export function getPageContentHeightPx(settings: CvSettings): number {
  const { widthMm, heightMm } = getPageDimensions(settings.pageSize ?? 'a4')
  const probe = document.createElement('div')
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  probe.style.width = `${widthMm}mm`
  probe.style.height = `${heightMm}mm`
  probe.style.boxSizing = 'border-box'
  probe.style.paddingTop = `${settings.pageMargins.top}cm`
  probe.style.paddingBottom = `${settings.pageMargins.bottom}cm`
  probe.style.paddingLeft = `${settings.pageMargins.left}cm`
  probe.style.paddingRight = `${settings.pageMargins.right}cm`
  document.body.appendChild(probe)

  const style = window.getComputedStyle(probe)
  const paddingTop = Number.parseFloat(style.paddingTop) || 0
  const paddingBottom = Number.parseFloat(style.paddingBottom) || 0
  const contentHeight = probe.clientHeight - paddingTop - paddingBottom

  document.body.removeChild(probe)
  return contentHeight
}

export function measureUnitBlockHeights(elements: HTMLElement[]): number[] {
  if (elements.length === 0) {
    return []
  }

  const parent = elements[0].parentElement
  if (!parent) {
    return elements.map((element) => element.offsetHeight)
  }

  return elements.map((element, index) => {
    if (index < elements.length - 1) {
      return elements[index + 1].offsetTop - element.offsetTop
    }

    return parent.scrollHeight - element.offsetTop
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

    if (
      keepWithNext &&
      nextHeight > 0 &&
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
