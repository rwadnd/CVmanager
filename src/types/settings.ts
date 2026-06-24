export type FontWeight = 'normal' | 'bold'
export type FontStyle = 'normal' | 'italic'

export interface TextStyle {
  fontFamily: string
  fontSize: number
  fontWeight: FontWeight
  fontStyle: FontStyle
  lineHeight: number
  letterSpacing: number
  color: string
}

export type TextStyleKey =
  | 'name'
  | 'title'
  | 'contact'
  | 'sectionHeader'
  | 'body'
  | 'entryTitle'
  | 'entryDate'
  | 'entryContext'
  | 'listItem'

export type PageSizeId = 'a4' | 'letter'
export type TextDirection = 'ltr' | 'rtl'

export interface PageMargins {
  top: number
  right: number
  bottom: number
  left: number
}

export interface SpacingSettings {
  nameAfter: number
  titleAfter: number
  contactAfter: number
  sectionBefore: number
  sectionAfter: number
  headerBefore: number
  headerAfter: number
  lineBefore: number
  lineAfter: number
  paragraphBefore: number
  paragraphAfter: number
  contextBefore: number
  contextAfter: number
  bulletBefore: number
  bulletBetween: number
  bulletAfter: number
  separatorBefore: number
  separatorAfter: number
}

export interface CvSettings {
  pageSize: PageSizeId
  textDirection: TextDirection
  pageMargins: PageMargins
  fonts: Record<TextStyleKey, TextStyle>
  spacing: SpacingSettings
}

export const TEXT_DIRECTION_OPTIONS: { value: TextDirection; label: string }[] = [
  { value: 'ltr', label: 'English (left to right)' },
  { value: 'rtl', label: 'Arabic (right to left)' },
]

export const TEXT_STYLE_LABELS: Record<TextStyleKey, string> = {
  name: 'Name',
  title: 'Job title',
  contact: 'Contact line',
  sectionHeader: 'Section headers',
  body: 'Body text',
  entryTitle: 'Entry titles',
  entryDate: 'Entry dates',
  entryContext: 'Entry context',
  listItem: 'List items',
}

export const FONT_FAMILY_OPTIONS = [
  'Calibri',
  'Arial',
  'Tahoma',
  'Segoe UI',
  'Times New Roman',
  'Traditional Arabic',
  'Arabic Typesetting',
  'Georgia',
  'Garamond',
  'Helvetica',
]
