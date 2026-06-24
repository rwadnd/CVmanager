import { useLayoutEffect, useRef, useState } from 'react'
import { getPageContentHeightPx, paginateElementIndices } from '../lib/pageSplit'
import type { CvSettings } from '../types/settings'

export function useCvPagination(settings: CvSettings, contentSignature: string) {
  const measureRef = useRef<HTMLDivElement>(null)
  const [pageUnitIndices, setPageUnitIndices] = useState<number[][]>([[]])

  useLayoutEffect(() => {
    const container = measureRef.current
    if (!container) {
      return
    }

    const measure = () => {
      const measurePage = container.querySelector<HTMLElement>('.preview-page-measure')
      const unitElements = Array.from(
        container.querySelectorAll<HTMLElement>('[data-page-unit]'),
      )

      if (!measurePage || unitElements.length === 0) {
        setPageUnitIndices([[]])
        return
      }

      const maxHeight = getPageContentHeightPx(settings)
      setPageUnitIndices(paginateElementIndices(unitElements, maxHeight))
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(container)
    const measurePage = container.querySelector('.preview-page-measure')
    if (measurePage) {
      observer.observe(measurePage)
    }

    return () => observer.disconnect()
  }, [settings, contentSignature])

  return { measureRef, pageUnitIndices }
}
