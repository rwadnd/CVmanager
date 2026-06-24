import { createId } from './id'
import type { ContactItem, CvDocument, CvSection, SubSection, SubSectionType } from '../types/cv'

export function createContactItem(text = ''): ContactItem {
  return {
    id: createId('contact'),
    text,
    link: '',
  }
}

export function createSubSection(type: SubSectionType): SubSection {
  const id = createId('sub')

  switch (type) {
    case 'paragraph':
      return { id, type, text: '' }
    case 'header':
      return { id, type, text: '', date: '' }
    case 'line':
      return { id, type, text: '' }
    case 'separator':
      return { id, type }
    case 'bullets':
      return { id, type, items: [''] }
    case 'entry':
      return { id, type, title: '', date: '', context: '', bullets: [''] }
    case 'numbered':
      return { id, type, items: [''] }
  }
}

export function createEmptyCvDocument(): CvDocument {
  return {
    header: {
      fullName: '',
      title: '',
      contactItems: [createContactItem()],
    },
    sections: [],
  }
}

export function createSection(header = 'NEW SECTION'): CvSection {
  return {
    id: createId('section'),
    header,
    enabled: true,
    subSections: [],
  }
}

export function cloneCvDocument(cv: CvDocument): CvDocument {
  return structuredClone(cv)
}

export function cloneCvDocumentWithFreshIds(cv: CvDocument): CvDocument {
  return {
    header: {
      ...cv.header,
      contactItems: cv.header.contactItems.map((item) => ({
        ...item,
        id: createId('contact'),
      })),
    },
    sections: cv.sections.map((section) => ({
      ...section,
      id: createId('section'),
      subSections: section.subSections.map((subSection) => ({
        ...subSection,
        id: createId('sub'),
      })),
    })),
  }
}
