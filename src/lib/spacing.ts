import type { SpacingSettings } from '../types/settings'

export type SpacingKey = keyof SpacingSettings

export type BlockSpacingKind =
  | 'header'
  | 'line'
  | 'paragraph'
  | 'context'
  | 'bullet'
  | 'separator'

export interface SpacingPair {
  before?: SpacingKey
  between?: SpacingKey
  after?: SpacingKey
  label: string
}

export interface SpacingGroupConfig {
  title: string
  description: string
  pairs: SpacingPair[]
}

export const SPACING_GROUPS: SpacingGroupConfig[] = [
  {
    title: 'Document header',
    description: 'Spacing below your name, title, and contact line.',
    pairs: [
      { label: 'Name', after: 'nameAfter' },
      { label: 'Job title', after: 'titleAfter' },
      { label: 'Contact line', after: 'contactAfter' },
    ],
  },
  {
    title: 'Sections',
    description: 'Spacing around section titles (SUMMARY, PROJECTS, etc.).',
    pairs: [{ label: 'Section', before: 'sectionBefore', after: 'sectionAfter' }],
  },
  {
    title: 'Headers',
    description: 'Content block headers and project/entry titles.',
    pairs: [{ label: 'Header', before: 'headerBefore', after: 'headerAfter' }],
  },
  {
    title: 'Lines',
    description: 'Single-line text blocks.',
    pairs: [{ label: 'Line', before: 'lineBefore', after: 'lineAfter' }],
  },
  {
    title: 'Paragraphs',
    description: 'Multi-line body text blocks.',
    pairs: [{ label: 'Paragraph', before: 'paragraphBefore', after: 'paragraphAfter' }],
  },
  {
    title: 'Context',
    description: 'Context lines under project or job entries.',
    pairs: [{ label: 'Context', before: 'contextBefore', after: 'contextAfter' }],
  },
  {
    title: 'Bullet points',
    description: 'Spacing before, between, and after list items.',
    pairs: [
      {
        label: 'Bullet point',
        before: 'bulletBefore',
        between: 'bulletBetween',
        after: 'bulletAfter',
      },
    ],
  },
  {
    title: 'Separators',
    description: 'Horizontal divider lines.',
    pairs: [{ label: 'Separator', before: 'separatorBefore', after: 'separatorAfter' }],
  },
]

export function blockSpacing(
  spacing: SpacingSettings,
  kind: BlockSpacingKind,
  options?: { isFirstListItem?: boolean; isLastListItem?: boolean },
): { before: number; after: number } {
  switch (kind) {
    case 'header':
      return { before: spacing.headerBefore, after: spacing.headerAfter }
    case 'line':
      return { before: spacing.lineBefore, after: spacing.lineAfter }
    case 'paragraph':
      return { before: spacing.paragraphBefore, after: spacing.paragraphAfter }
    case 'context':
      return { before: spacing.contextBefore, after: spacing.contextAfter }
    case 'bullet':
      return {
        before: options?.isFirstListItem ? spacing.bulletBefore : 0,
        after: options?.isLastListItem ? spacing.bulletAfter : spacing.bulletBetween,
      }
    case 'separator':
      return { before: spacing.separatorBefore, after: spacing.separatorAfter }
  }
}

export const CONTENT_BEFORE_SPACING_KEYS: SpacingKey[] = [
  'headerBefore',
  'lineBefore',
  'paragraphBefore',
  'contextBefore',
  'bulletBefore',
  'separatorBefore',
]
