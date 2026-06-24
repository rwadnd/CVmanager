import { defaultCv } from '../data/defaultCv'
import type {
  ContactItem,
  CvDocument,
  CvHeader,
  CvSection,
  SubSection,
  SubSectionType,
} from '../types/cv'

const CV_STORAGE_KEY = 'cv-manager.cv'

const SUB_SECTION_TYPES: SubSectionType[] = [
  'paragraph',
  'header',
  'line',
  'separator',
  'bullets',
  'entry',
  'numbered',
]

export function loadPersistedCv(): CvDocument {
  try {
    const raw = window.localStorage.getItem(CV_STORAGE_KEY)
    if (!raw) {
      return defaultCv
    }

    const parsed = JSON.parse(raw) as Partial<CvDocument>
    return mergeCvDocument(defaultCv, parsed)
  } catch {
    return defaultCv
  }
}

export function savePersistedCv(cv: CvDocument): void {
  window.localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cv))
}

export function normalizeCvDocument(stored: Partial<CvDocument>): CvDocument {
  return mergeCvDocument(defaultCv, stored)
}

function mergeCvDocument(base: CvDocument, stored: Partial<CvDocument>): CvDocument {
  const sections = Array.isArray(stored.sections)
    ? stored.sections.map(normalizeSection).filter((section): section is CvSection => section !== null)
    : base.sections

  return {
    header: mergeHeader(base.header, stored.header),
    sections: sections.length > 0 ? sections : base.sections,
  }
}

function mergeHeader(base: CvHeader, stored?: Partial<CvHeader>): CvHeader {
  if (!stored) {
    return base
  }

  const contactItems = Array.isArray(stored.contactItems)
    ? stored.contactItems.filter(isContactItem)
    : base.contactItems

  return {
    fullName: typeof stored.fullName === 'string' ? stored.fullName : base.fullName,
    title: typeof stored.title === 'string' ? stored.title : base.title,
    contactItems: contactItems.length > 0 ? contactItems : base.contactItems,
  }
}

function normalizeSection(stored: Partial<CvSection>): CvSection | null {
  if (typeof stored.id !== 'string' || typeof stored.header !== 'string') {
    return null
  }

  return {
    id: stored.id,
    header: stored.header,
    enabled: typeof stored.enabled === 'boolean' ? stored.enabled : true,
    subSections: Array.isArray(stored.subSections)
      ? stored.subSections.map(normalizeSubSection).filter((subSection): subSection is SubSection => subSection !== null)
      : [],
  }
}

function isContactItem(value: unknown): value is ContactItem {
  if (!value || typeof value !== 'object') {
    return false
  }

  const item = value as ContactItem
  return (
    typeof item.id === 'string' &&
    typeof item.text === 'string' &&
    typeof item.link === 'string'
  )
}

export function normalizeSubSection(value: unknown): SubSection | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  const raw = value as { id?: string; type?: string; text?: string; date?: string }
  if (raw.type === 'header' && typeof raw.id === 'string' && typeof raw.text === 'string') {
    return {
      id: raw.id,
      type: 'header',
      text: raw.text,
      date: typeof raw.date === 'string' ? raw.date : '',
    }
  }

  if (raw.type === 'line' && typeof raw.text !== 'string' && typeof raw.id === 'string') {
    return { id: raw.id, type: 'separator' }
  }

  return isSubSection(value) ? value : null
}

function isSubSection(value: unknown): value is SubSection {
  if (!value || typeof value !== 'object') {
    return false
  }

  const subSection = value as SubSection
  if (typeof subSection.id !== 'string' || !SUB_SECTION_TYPES.includes(subSection.type)) {
    return false
  }

  switch (subSection.type) {
    case 'paragraph':
    case 'line':
      return typeof subSection.text === 'string'
    case 'header':
      return typeof subSection.text === 'string' && typeof subSection.date === 'string'
    case 'separator':
      return true
    case 'bullets':
    case 'numbered':
      return Array.isArray(subSection.items)
    case 'entry':
      return (
        typeof subSection.title === 'string' &&
        typeof subSection.date === 'string' &&
        typeof subSection.context === 'string' &&
        Array.isArray(subSection.bullets)
      )
  }
}
