export type CvTemplate = 'modern' | 'classic'

export type SubSectionType =
  | 'paragraph'
  | 'header'
  | 'line'
  | 'separator'
  | 'bullets'
  | 'entry'
  | 'numbered'

export interface ContactItem {
  id: string
  text: string
  link: string
}

export interface CvHeader {
  fullName: string
  title: string
  contactItems: ContactItem[]
}

export interface ParagraphSubSection {
  id: string
  type: 'paragraph'
  text: string
}

export interface HeaderSubSection {
  id: string
  type: 'header'
  text: string
  date: string
}

export interface LineSubSection {
  id: string
  type: 'line'
  text: string
}

export interface SeparatorSubSection {
  id: string
  type: 'separator'
}

export interface BulletsSubSection {
  id: string
  type: 'bullets'
  items: string[]
}

export interface EntrySubSection {
  id: string
  type: 'entry'
  title: string
  date: string
  context: string
  bullets: string[]
}

export interface NumberedSubSection {
  id: string
  type: 'numbered'
  items: string[]
}

export type SubSection =
  | ParagraphSubSection
  | HeaderSubSection
  | LineSubSection
  | SeparatorSubSection
  | BulletsSubSection
  | EntrySubSection
  | NumberedSubSection

export interface CvSection {
  id: string
  header: string
  enabled: boolean
  subSections: SubSection[]
}

export interface CvDocument {
  header: CvHeader
  sections: CvSection[]
}

export const SUB_SECTION_LABELS: Record<SubSectionType, string> = {
  paragraph: 'Paragraph',
  header: 'Header',
  line: 'Line',
  separator: 'Separator',
  bullets: 'Bullet list',
  entry: 'Title + date + bullets',
  numbered: 'Numbered list',
}
