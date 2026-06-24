import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { CvDocument } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings, PageSizeId, TextStyle, TextStyleKey } from '../types/settings'
import { TEXT_STYLE_LABELS } from '../types/settings'
import { useCvPagination } from '../hooks/useCvPagination'
import { usePreviewPageScale } from '../hooks/usePreviewPageScale'
import { clampPopoverPosition } from '../lib/clampPopoverPosition'
import {
  PAGE_SIZES,
  PREVIEW_ZOOM_STEP,
  clampPreviewZoom,
  fitPreviewScale,
  getPageDimensions,
  measurePageSizePx,
} from '../lib/pageSize'
import { buildPreviewUnits, previewUnitsSignature } from '../lib/previewUnits'
import { settingsToPageStyle } from '../lib/settingsStyle'
import { documentLang, isRtl } from '../lib/textDirection'
import { CustomFontsStyle } from './CustomFontsStyle'
import { FontFamilySelect } from './FontFamilySelect'
import { CvPreviewUnits } from './PreviewUnitRenderer'
import './CvPreview.css'

interface CvPreviewProps {
  cv: CvDocument
  settings: CvSettings
  customFonts: CustomFont[]
  onSettingsChange: (settings: CvSettings) => void
}

export function CvPreview({ cv, settings, customFonts, onSettingsChange }: CvPreviewProps) {
  const [selectedStyle, setSelectedStyle] = useState<TextStyleKey | null>(null)
  const [popoverAnchor, setPopoverAnchor] = useState({ x: 0, y: 0 })
  const [popoverStyle, setPopoverStyle] = useState({
    left: 0,
    top: 0,
    transform: 'translate(-50%, -100%)',
  })
  const [zoom, setZoom] = useState(1)
  const popoverRef = useRef<HTMLDivElement>(null)
  const pageWrapRef = useRef<HTMLDivElement>(null)
  const pageSize = settings.pageSize ?? 'a4'
  const pageDimensions = getPageDimensions(pageSize)
  const rtl = isRtl(settings)
  const lang = documentLang(settings)
  const selectedTextStyle = selectedStyle ? settings.fonts[selectedStyle] : null
  const units = useMemo(() => buildPreviewUnits(cv), [cv])
  const contentSignature = useMemo(
    () =>
      `${previewUnitsSignature(cv)}|${JSON.stringify(settings)}|${customFonts.map((font) => font.id).join(',')}`,
    [cv, settings, customFonts],
  )
  const { measureRef, pageUnitIndices } = useCvPagination(settings, contentSignature)
  const { scale: previewScale, pageWidthPx, pageHeightPx, scaledHeight } = usePreviewPageScale(
    pageSize,
    pageUnitIndices.length,
    zoom,
  )

  const pageStyle = useMemo(
    () => ({
      ...settingsToPageStyle(settings, customFonts),
      width: pageWidthPx,
      height: pageHeightPx,
      minWidth: pageWidthPx,
      minHeight: pageHeightPx,
    }),
    [settings, customFonts, pageWidthPx, pageHeightPx],
  )

  const measurePageStyle = useMemo(
    () => ({
      ...settingsToPageStyle(settings, customFonts),
      width: pageWidthPx,
      minWidth: pageWidthPx,
    }),
    [settings, customFonts, pageWidthPx],
  )

  useLayoutEffect(() => {
    const wrap = pageWrapRef.current
    if (!wrap) {
      return
    }

    const pageSizePx = measurePageSizePx(pageSize)
    const style = window.getComputedStyle(wrap)
    const paddingX =
      (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0)
    const paddingY =
      (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0)
    const toolbarReserve = 56

    setZoom(
      fitPreviewScale(
        pageSizePx,
        Math.max(0, wrap.clientWidth - paddingX),
        Math.max(0, wrap.clientHeight - paddingY - toolbarReserve),
      ),
    )
  }, [pageSize])

  const handleStyleSelect = (styleKey: TextStyleKey, event: MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    setSelectedStyle(styleKey)
    setPopoverAnchor({
      x: rect.left + rect.width / 2,
      y: rect.top,
    })
  }

  useLayoutEffect(() => {
    if (!selectedStyle || !popoverRef.current) {
      return
    }

    const updatePosition = () => {
      if (!popoverRef.current) {
        return
      }

      const { width, height } = popoverRef.current.getBoundingClientRect()
      setPopoverStyle(clampPopoverPosition(popoverAnchor, width, height))
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [selectedStyle, popoverAnchor, selectedTextStyle])

  const handleStyleChange = <K extends keyof TextStyle>(field: K, value: TextStyle[K]) => {
    if (!selectedStyle) return
    onSettingsChange({
      ...settings,
      fonts: {
        ...settings.fonts,
        [selectedStyle]: {
          ...settings.fonts[selectedStyle],
          [field]: value,
        },
      },
    })
  }

  const handlePageSizeChange = (nextPageSize: PageSizeId) => {
    onSettingsChange({
      ...settings,
      pageSize: nextPageSize,
    })
  }

  const zoomOut = () => {
    setZoom((current) => clampPreviewZoom(current - PREVIEW_ZOOM_STEP))
  }

  const zoomIn = () => {
    setZoom((current) => clampPreviewZoom(current + PREVIEW_ZOOM_STEP))
  }

  return (
    <div className="preview-shell" onClick={() => setSelectedStyle(null)}>
      <CustomFontsStyle fonts={customFonts} />
      <div className="preview-toolbar">
        <span className="preview-label">Live preview</span>
        <div className="preview-toolbar-actions">
          <span className="preview-hint">
            {pageUnitIndices.length} page{pageUnitIndices.length === 1 ? '' : 's'}
          </span>
          <label className="preview-page-size">
            <span>Page size</span>
            <select
              value={pageSize}
              onChange={(event) => handlePageSizeChange(event.target.value as PageSizeId)}
              onClick={(event) => event.stopPropagation()}
            >
              {(Object.keys(PAGE_SIZES) as PageSizeId[]).map((id) => (
                <option key={id} value={id}>
                  {PAGE_SIZES[id].label} ({PAGE_SIZES[id].widthMm}×{PAGE_SIZES[id].heightMm} mm)
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="preview-page-wrap" ref={pageWrapRef}>
        <div
          className="preview-pages"
          style={{
            zoom: previewScale,
            height: scaledHeight,
          }}
        >
          {pageUnitIndices.map((unitIndices, pageIndex) => (
            <article
              key={pageIndex}
              className={`preview-page${rtl ? ' preview-page--rtl' : ''}`}
              style={pageStyle}
              dir={rtl ? 'rtl' : 'ltr'}
              lang={lang}
              aria-label={`CV document preview page ${pageIndex + 1}`}
            >
              <CvPreviewUnits
                units={units}
                unitIndices={unitIndices}
                cv={cv}
                selectedStyle={selectedStyle}
                onSelectStyle={handleStyleSelect}
              />
            </article>
          ))}
        </div>
      </div>

      <div className="preview-zoom-bar">
        <button
          type="button"
          className="preview-zoom-btn"
          onClick={(event) => {
            event.stopPropagation()
            zoomOut()
          }}
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="preview-zoom-label">{Math.round(previewScale * 100)}%</span>
        <button
          type="button"
          className="preview-zoom-btn"
          onClick={(event) => {
            event.stopPropagation()
            zoomIn()
          }}
          aria-label="Zoom in"
        >
          +
        </button>
        <span className="preview-zoom-size">
          {pageDimensions.label} · {pageDimensions.widthMm}×{pageDimensions.heightMm} mm
        </span>
      </div>

      <div className="preview-measure" ref={measureRef} aria-hidden="true">
        <div
          className={`preview-page preview-page-measure${rtl ? ' preview-page--rtl' : ''}`}
          style={measurePageStyle}
          dir={rtl ? 'rtl' : 'ltr'}
          lang={lang}
        >
          <CvPreviewUnits
            units={units}
            cv={cv}
            selectedStyle={selectedStyle}
            onSelectStyle={handleStyleSelect}
          />
        </div>
      </div>

      {selectedStyle && selectedTextStyle && (
        <div
          ref={popoverRef}
          className="hover-style-popover"
          style={popoverStyle}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="hover-style-title">{TEXT_STYLE_LABELS[selectedStyle]}</div>
          <div className="hover-style-grid">
            <label>
              Font
              <FontFamilySelect
                value={selectedTextStyle.fontFamily}
                customFonts={customFonts}
                onChange={(value) => handleStyleChange('fontFamily', value)}
              />
            </label>
            <label>
              Size
              <input
                type="number"
                min={6}
                max={48}
                step={0.5}
                value={selectedTextStyle.fontSize}
                onChange={(event) => handleStyleChange('fontSize', Number(event.target.value))}
              />
            </label>
            <label>
              Weight
              <select
                value={selectedTextStyle.fontWeight}
                onChange={(event) =>
                  handleStyleChange('fontWeight', event.target.value as TextStyle['fontWeight'])
                }
              >
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
              </select>
            </label>
            <label>
              Style
              <select
                value={selectedTextStyle.fontStyle}
                onChange={(event) =>
                  handleStyleChange('fontStyle', event.target.value as TextStyle['fontStyle'])
                }
              >
                <option value="normal">Normal</option>
                <option value="italic">Italic</option>
              </select>
            </label>
            <label>
              Line
              <input
                type="number"
                min={1}
                max={3}
                step={0.05}
                value={selectedTextStyle.lineHeight}
                onChange={(event) => handleStyleChange('lineHeight', Number(event.target.value))}
              />
            </label>
            <label>
              Color
              <input
                type="color"
                value={selectedTextStyle.color}
                onChange={(event) => handleStyleChange('color', event.target.value)}
              />
            </label>
          </div>
          <button
            type="button"
            className="hover-style-close"
            onClick={() => setSelectedStyle(null)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}
