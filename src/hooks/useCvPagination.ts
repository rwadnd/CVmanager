import { useLayoutEffect, useRef, useState } from 'react'
import { getPageContentHeightPx, paginateElementIndices } from '../lib/pageSplit'
import { measurePageSizePx } from '../lib/pageSize'
import type { CvSettings } from '../types/settings'

export function useCvPagination(settings: CvSettings, contentSignature: string) {
  const measureRef = useRef<HTMLDivElement>(null)
  const [pageUnitIndices, setPageUnitIndices] = useState<number[][]>([[]])
  const pageSize = settings.pageSize ?? 'a4'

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

      const pageHeightPx = measurePageSizePx(pageSize).height
      const maxHeight = getPageContentHeightPx(settings, pageHeightPx)
      setPageUnitIndices(paginateElementIndices(unitElements, maxHeight))
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(container)
    const measurePage = container.querySelector('.preview-page-measure')
    if (measurePage) {
      observer.observe(measurePage)
    }
    container.querySelectorAll('[data-page-unit]').forEach((element) => {
      observer.observe(element)
    })

    return () => observer.disconnect()
  }, [settings, contentSignature, pageSize])

  return { measureRef, pageUnitIndices }
}
