import type { MouseEvent } from 'react'
import type { CvDocument } from '../types/cv'
import type { TextStyleKey } from '../types/settings'
import { normalizeContactUrl } from '../lib/contactUrl'
import type { PreviewUnitDef } from '../lib/previewUnits'
import { InlineFormattedText } from './InlineFormattedText'

interface PreviewUnitRendererProps {
  unit: PreviewUnitDef
  cv: CvDocument
  selectedStyle?: TextStyleKey | null
  onSelectStyle?: (styleKey: TextStyleKey, event: MouseEvent<HTMLElement>) => void
}

export function PreviewUnitRenderer({
  unit,
  cv,
  selectedStyle,
  onSelectStyle,
}: PreviewUnitRendererProps) {
  const editableClass = (styleKey: TextStyleKey) =>
    `cv-editable ${selectedStyle === styleKey ? 'is-selected' : ''}`.trim()

  switch (unit.type) {
    case 'name':
      return (
        <div className="cv-page-unit" data-page-unit>
          <h1
            className={`cv-name ${editableClass('name')}`}
            onClick={(event) => onSelectStyle?.('name', event)}
          >
            {cv.header.fullName || 'YOUR NAME'}
          </h1>
        </div>
      )

    case 'title':
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-title ${editableClass('title')}`}
            onClick={(event) => onSelectStyle?.('title', event)}
          >
            <InlineFormattedText text={cv.header.title || 'Job Title'} />
          </p>
        </div>
      )

    case 'contact': {
      const contactItems = cv.header.contactItems.filter((item) => item.text.trim().length > 0)
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-contact ${editableClass('contact')}`}
            onClick={(event) => onSelectStyle?.('contact', event)}
          >
            {contactItems.map((item, index) => (
              <span key={item.id}>
                {index > 0 && <span className="cv-contact-sep"> - </span>}
                {item.link.trim() ? (
                  <a
                    className="cv-contact-item cv-contact-link"
                    href={normalizeContactUrl(item.link)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <InlineFormattedText text={item.text} />
                  </a>
                ) : (
                  <span className="cv-contact-item">
                    <InlineFormattedText text={item.text} />
                  </span>
                )}
              </span>
            ))}
          </p>
        </div>
      )
    }

    case 'section-title':
      return (
        <div className="cv-page-unit cv-page-unit-section" data-page-unit data-keep-with-next="true">
          <h2
            className={`cv-section-title ${editableClass('sectionHeader')}`}
            onClick={(event) => onSelectStyle?.('sectionHeader', event)}
          >
            <InlineFormattedText text={unit.header || 'SECTION'} />
          </h2>
        </div>
      )

    case 'paragraph':
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-paragraph ${editableClass('body')}`}
            onClick={(event) => onSelectStyle?.('body', event)}
          >
            <InlineFormattedText text={unit.text} />
          </p>
        </div>
      )

    case 'header-row':
      return (
        <div className="cv-page-unit" data-page-unit data-keep-with-next="true">
          <div className="cv-block-header-row">
            <div className="cv-entry-head">
              <span
                className={`cv-block-header-title ${editableClass('sectionHeader')}`}
                onClick={(event) => onSelectStyle?.('sectionHeader', event)}
              >
                <InlineFormattedText text={unit.text} />
              </span>
              <span
                className={`cv-entry-date ${editableClass('entryDate')}`}
                onClick={(event) => onSelectStyle?.('entryDate', event)}
              >
                <InlineFormattedText text={unit.date} />
              </span>
            </div>
          </div>
        </div>
      )

    case 'text-line':
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-text-line ${editableClass('body')}`}
            onClick={(event) => onSelectStyle?.('body', event)}
          >
            <InlineFormattedText text={unit.text} />
          </p>
        </div>
      )

    case 'separator':
      return (
        <div className="cv-page-unit" data-page-unit>
          <hr className="cv-separator" aria-hidden="true" />
        </div>
      )

    case 'entry-head':
      return (
        <div className="cv-page-unit" data-page-unit data-keep-with-next="true">
          <div className="cv-entry-head">
            <span
              className={`cv-entry-title ${editableClass('entryTitle')}`}
              onClick={(event) => onSelectStyle?.('entryTitle', event)}
            >
              <InlineFormattedText text={unit.title} />
            </span>
            <span
              className={`cv-entry-date ${editableClass('entryDate')}`}
              onClick={(event) => onSelectStyle?.('entryDate', event)}
            >
              <InlineFormattedText text={unit.date} />
            </span>
          </div>
        </div>
      )

    case 'entry-context':
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-entry-context ${editableClass('entryContext')}`}
            onClick={(event) => onSelectStyle?.('entryContext', event)}
          >
            <InlineFormattedText text={unit.text} />
          </p>
        </div>
      )

    case 'list-item': {
      const listClassName =
        unit.listKind === 'numbered' ? 'cv-list cv-list-numbered' : 'cv-list'
      const listUnitClasses = ['cv-page-unit', 'cv-page-unit-list-item']
      if (unit.isFirstInList) listUnitClasses.push('cv-page-unit-bullet-first')
      if (unit.isLastInList) listUnitClasses.push('cv-page-unit-bullet-last')

      return (
        <div className={listUnitClasses.join(' ')} data-page-unit>
          {unit.listKind === 'numbered' ? (
            <ol className={listClassName} start={unit.index + 1}>
              <li
                className={editableClass('listItem')}
                onClick={(event) => onSelectStyle?.('listItem', event)}
              >
                <InlineFormattedText text={unit.item} />
              </li>
            </ol>
          ) : (
            <ul className={listClassName}>
              <li
                className={editableClass('listItem')}
                onClick={(event) => onSelectStyle?.('listItem', event)}
              >
                <InlineFormattedText text={unit.item} />
              </li>
            </ul>
          )}
        </div>
      )
    }

    case 'empty-message':
      return (
        <div className="cv-page-unit" data-page-unit>
          <p
            className={`cv-empty ${editableClass('body')}`}
            onClick={(event) => onSelectStyle?.('body', event)}
          >
            Add and enable sections on the right to build your CV.
          </p>
        </div>
      )
  }
}

interface CvPreviewUnitsProps {
  units: PreviewUnitDef[]
  unitIndices?: number[]
  cv: CvDocument
  selectedStyle?: TextStyleKey | null
  onSelectStyle?: (styleKey: TextStyleKey, event: MouseEvent<HTMLElement>) => void
}

export function CvPreviewUnits({
  units,
  unitIndices,
  cv,
  selectedStyle,
  onSelectStyle,
}: CvPreviewUnitsProps) {
  const indices = unitIndices ?? units.map((_, index) => index)

  return (
    <>
      {indices.map((unitIndex) => {
        const unit = units[unitIndex]
        if (!unit) {
          return null
        }

        return (
          <PreviewUnitRenderer
            key={unit.id}
            unit={unit}
            cv={cv}
            selectedStyle={selectedStyle}
            onSelectStyle={onSelectStyle}
          />
        )
      })}
    </>
  )
}
