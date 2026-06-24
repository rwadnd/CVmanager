import type { SubSection } from '../types/cv'
import { SUB_SECTION_LABELS } from '../types/cv'
import { stripInlineMarkup } from './inlineTextFormat'

export function suggestSavedSubSectionName(
  sectionHeader: string,
  subSection: SubSection,
): string {
  const sectionLabel = sectionHeader.trim() || 'Section'

  switch (subSection.type) {
    case 'paragraph': {
      const text = stripInlineMarkup(subSection.text).trim()
      return text.slice(0, 60) || `${sectionLabel} paragraph`
    }
    case 'header': {
      const text = stripInlineMarkup(subSection.text).trim()
      return text || `${sectionLabel} header`
    }
    case 'line': {
      const text = stripInlineMarkup(subSection.text).trim()
      return text || `${sectionLabel} line`
    }
    case 'separator':
      return `${sectionLabel} separator`
    case 'bullets':
      return `${sectionLabel} bullets`
    case 'numbered':
      return `${sectionLabel} numbered list`
    case 'entry': {
      const title = stripInlineMarkup(subSection.title).trim()
      return title || `${sectionLabel} entry`
    }
    default:
      return sectionLabel
  }
}

export function formatSavedSubSectionLabel(
  name: string | undefined,
  subSection: SubSection,
): string {
  const trimmed = name?.trim()
  if (trimmed) {
    return trimmed
  }

  return SUB_SECTION_LABELS[subSection.type]
}
