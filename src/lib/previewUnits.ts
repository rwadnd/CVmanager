import type { CvDocument, SubSection } from '../types/cv'

export type PreviewUnitDef =
  | { id: string; type: 'name' }
  | { id: string; type: 'title' }
  | { id: string; type: 'contact' }
  | { id: string; type: 'section-title'; sectionId: string; header: string }
  | { id: string; type: 'paragraph'; subSectionId: string; text: string }
  | { id: string; type: 'header-row'; subSectionId: string; text: string; date: string }
  | { id: string; type: 'text-line'; subSectionId: string; text: string }
  | { id: string; type: 'separator'; subSectionId: string }
  | { id: string; type: 'entry-head'; subSectionId: string; title: string; date: string }
  | { id: string; type: 'entry-context'; subSectionId: string; text: string }
  | {
      id: string
      type: 'list-item'
      subSectionId: string
      listKind: 'bullets' | 'numbered' | 'entry-bullets'
      index: number
      item: string
      isFirstInList: boolean
      isLastInList: boolean
    }
  | { id: string; type: 'empty-message' }

export function buildPreviewUnits(cv: CvDocument): PreviewUnitDef[] {
  const units: PreviewUnitDef[] = [
    { id: 'header-name', type: 'name' },
    { id: 'header-title', type: 'title' },
  ]

  const contactItems = cv.header.contactItems.filter((item) => item.text.trim().length > 0)
  if (contactItems.length > 0) {
    units.push({ id: 'header-contact', type: 'contact' })
  }

  const enabledSections = cv.sections.filter((section) => section.enabled)

  for (const section of enabledSections) {
    units.push({
      id: `section-${section.id}-title`,
      type: 'section-title',
      sectionId: section.id,
      header: section.header,
    })

    for (const subSection of section.subSections) {
      addSubSectionUnits(units, subSection)
    }
  }

  if (enabledSections.length === 0) {
    units.push({ id: 'empty-message', type: 'empty-message' })
  }

  return units
}

function addSubSectionUnits(units: PreviewUnitDef[], subSection: SubSection): void {
  switch (subSection.type) {
    case 'paragraph':
      if (!subSection.text.trim()) return
      units.push({
        id: `${subSection.id}-paragraph`,
        type: 'paragraph',
        subSectionId: subSection.id,
        text: subSection.text,
      })
      return

    case 'header':
      if (!subSection.text.trim() && !subSection.date.trim()) return
      units.push({
        id: `${subSection.id}-header`,
        type: 'header-row',
        subSectionId: subSection.id,
        text: subSection.text,
        date: subSection.date,
      })
      return

    case 'line':
      if (!subSection.text.trim()) return
      units.push({
        id: `${subSection.id}-line`,
        type: 'text-line',
        subSectionId: subSection.id,
        text: subSection.text,
      })
      return

    case 'separator':
      units.push({
        id: `${subSection.id}-separator`,
        type: 'separator',
        subSectionId: subSection.id,
      })
      return

    case 'bullets':
      addListItemUnits(units, subSection.id, subSection.items, 'bullets')
      return

    case 'numbered':
      addListItemUnits(units, subSection.id, subSection.items, 'numbered')
      return

    case 'entry':
      addEntryUnits(units, subSection)
  }
}

function addListItemUnits(
  units: PreviewUnitDef[],
  subSectionId: string,
  items: string[],
  listKind: 'bullets' | 'numbered' | 'entry-bullets',
): void {
  const visibleItems = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.trim())

  visibleItems.forEach(({ item, index }, visibleIndex) => {
    units.push({
      id: `${subSectionId}-${listKind}-${index}`,
      type: 'list-item',
      subSectionId,
      listKind,
      index,
      item,
      isFirstInList: visibleIndex === 0,
      isLastInList: visibleIndex === visibleItems.length - 1,
    })
  })
}

function addEntryUnits(
  units: PreviewUnitDef[],
  subSection: Extract<SubSection, { type: 'entry' }>,
): void {
  if (subSection.title.trim() || subSection.date.trim()) {
    units.push({
      id: `${subSection.id}-entry-head`,
      type: 'entry-head',
      subSectionId: subSection.id,
      title: subSection.title,
      date: subSection.date,
    })
  }

  if (subSection.context.trim()) {
    units.push({
      id: `${subSection.id}-entry-context`,
      type: 'entry-context',
      subSectionId: subSection.id,
      text: subSection.context,
    })
  }

  addListItemUnits(units, subSection.id, subSection.bullets, 'entry-bullets')
}

export function previewUnitsSignature(cv: CvDocument): string {
  return JSON.stringify(buildPreviewUnits(cv))
}
