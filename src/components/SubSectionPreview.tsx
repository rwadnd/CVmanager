import type { MouseEvent } from 'react'
import type { SubSection } from '../types/cv'
import type { TextStyleKey } from '../types/settings'

interface SubSectionPreviewProps {
  subSection: SubSection
  selectedStyle?: TextStyleKey | null
  onSelectStyle?: (styleKey: TextStyleKey, event: MouseEvent<HTMLElement>) => void
}

export function SubSectionPreview({
  subSection,
  selectedStyle,
  onSelectStyle,
}: SubSectionPreviewProps) {
  const editableClass = (styleKey: TextStyleKey) =>
    `cv-editable ${selectedStyle === styleKey ? 'is-selected' : ''}`.trim()

  switch (subSection.type) {
    case 'paragraph':
      if (!subSection.text.trim()) return null
      return (
        <p
          className={`cv-paragraph ${editableClass('body')}`}
          onClick={(event) => onSelectStyle?.('body', event)}
        >
          {subSection.text}
        </p>
      )

    case 'header':
      if (!subSection.text.trim() && !subSection.date.trim()) return null
      return (
        <div className="cv-block-header-row">
          <div className="cv-entry-head">
            <span
              className={`cv-block-header-title ${editableClass('sectionHeader')}`}
              onClick={(event) => onSelectStyle?.('sectionHeader', event)}
            >
              {subSection.text}
            </span>
            <span
              className={`cv-entry-date ${editableClass('entryDate')}`}
              onClick={(event) => onSelectStyle?.('entryDate', event)}
            >
              {subSection.date}
            </span>
          </div>
        </div>
      )

    case 'line':
      if (!subSection.text.trim()) return null
      return (
        <p
          className={`cv-text-line ${editableClass('body')}`}
          onClick={(event) => onSelectStyle?.('body', event)}
        >
          {subSection.text}
        </p>
      )

    case 'separator':
      return <hr className="cv-separator" aria-hidden="true" />

    case 'bullets': {
      const items = subSection.items.filter((item) => item.trim())
      if (items.length === 0) return null
      return (
        <ul className="cv-list cv-list--grouped">
          {items.map((item, index) => (
            <li
              key={index}
              className={editableClass('listItem')}
              onClick={(event) => onSelectStyle?.('listItem', event)}
            >
              {item}
            </li>
          ))}
        </ul>
      )
    }

    case 'numbered': {
      const items = subSection.items.filter((item) => item.trim())
      if (items.length === 0) return null
      return (
        <ol className="cv-list cv-list-numbered cv-list--grouped">
          {items.map((item, index) => (
            <li
              key={index}
              className={editableClass('listItem')}
              onClick={(event) => onSelectStyle?.('listItem', event)}
            >
              {item}
            </li>
          ))}
        </ol>
      )
    }

    case 'entry':
      if (
        !subSection.title.trim() &&
        !subSection.date.trim() &&
        !subSection.context.trim() &&
        subSection.bullets.every((item) => !item.trim())
      ) {
        return null
      }
      return (
        <div className="cv-entry">
          {(subSection.title.trim() || subSection.date.trim()) && (
            <div className="cv-entry-head">
              <span
                className={`cv-entry-title ${editableClass('entryTitle')}`}
                onClick={(event) => onSelectStyle?.('entryTitle', event)}
              >
                {subSection.title}
              </span>
              <span
                className={`cv-entry-date ${editableClass('entryDate')}`}
                onClick={(event) => onSelectStyle?.('entryDate', event)}
              >
                {subSection.date}
              </span>
            </div>
          )}
          {subSection.context.trim() && (
            <p
              className={`cv-entry-context ${editableClass('entryContext')}`}
              onClick={(event) => onSelectStyle?.('entryContext', event)}
            >
              {subSection.context}
            </p>
          )}
          {subSection.bullets.some((item) => item.trim()) && (
            <ul className="cv-list cv-list--grouped">
              {subSection.bullets
                .filter((item) => item.trim())
                .map((item, index) => (
                  <li
                    key={index}
                    className={editableClass('listItem')}
                    onClick={(event) => onSelectStyle?.('listItem', event)}
                  >
                    {item}
                  </li>
                ))}
            </ul>
          )}
        </div>
      )
  }
}
