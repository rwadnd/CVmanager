import type { CSSProperties } from 'react'
import { isCustomFontFamily } from './customFonts'
import { getPageDimensions } from './pageSize'
import type { CustomFont } from '../types/fonts'
import type { CvSettings, TextStyle, TextStyleKey } from '../types/settings'

export function settingsToPageStyle(
  settings: CvSettings,
  customFonts: readonly CustomFont[] = [],
): CSSProperties {
  const { pageMargins, fonts, spacing } = settings

  const vars: Record<string, string> = {
    '--page-margin-top': `${pageMargins.top}cm`,
    '--page-margin-right': `${pageMargins.right}cm`,
    '--page-margin-bottom': `${pageMargins.bottom}cm`,
    '--page-margin-left': `${pageMargins.left}cm`,
    '--page-margin-inline-start': `${pageMargins.left}cm`,
    '--page-margin-inline-end': `${pageMargins.right}cm`,
    '--spacing-name-after': `${spacing.nameAfter}pt`,
    '--spacing-title-after': `${spacing.titleAfter}pt`,
    '--spacing-contact-after': `${spacing.contactAfter}pt`,
    '--spacing-section-before': `${spacing.sectionBefore}pt`,
    '--spacing-section-after': `${spacing.sectionAfter}pt`,
    '--spacing-header-before': `${spacing.headerBefore}pt`,
    '--spacing-header-after': `${spacing.headerAfter}pt`,
    '--spacing-line-before': `${spacing.lineBefore}pt`,
    '--spacing-line-after': `${spacing.lineAfter}pt`,
    '--spacing-paragraph-before': `${spacing.paragraphBefore}pt`,
    '--spacing-paragraph-after': `${spacing.paragraphAfter}pt`,
    '--spacing-context-before': `${spacing.contextBefore}pt`,
    '--spacing-context-after': `${spacing.contextAfter}pt`,
    '--spacing-bullet-before': `${spacing.bulletBefore}pt`,
    '--spacing-bullet-between': `${spacing.bulletBetween}pt`,
    '--spacing-bullet-after': `${spacing.bulletAfter}pt`,
    '--spacing-separator-before': `${spacing.separatorBefore}pt`,
    '--spacing-separator-after': `${spacing.separatorAfter}pt`,
  }

  for (const key of Object.keys(fonts) as TextStyleKey[]) {
    Object.assign(vars, textStyleToVars(key, fonts[key], customFonts))
  }

  return vars as CSSProperties
}

function textStyleToVars(
  key: TextStyleKey,
  style: TextStyle,
  customFonts: readonly CustomFont[],
): Record<string, string> {
  const prefix = `--font-${key}`
  const family = cssFontFamily(style.fontFamily, customFonts)
  return {
    [`${prefix}-family`]: family,
    [`${prefix}-size`]: `${style.fontSize}pt`,
    [`${prefix}-weight`]: style.fontWeight === 'bold' ? '700' : '400',
    [`${prefix}-style`]: style.fontStyle,
    [`${prefix}-line-height`]: String(style.lineHeight),
    [`${prefix}-letter-spacing`]: `${style.letterSpacing}em`,
    [`${prefix}-color`]: style.color,
  }
}

function cssFontFamily(familyName: string, customFonts: readonly CustomFont[]): string {
  const quoted = familyName.includes(' ') ? `"${familyName.replace(/"/g, '\\"')}"` : familyName
  if (isCustomFontFamily(familyName, customFonts)) {
    return `${quoted}, 'Segoe UI', Arial, sans-serif`
  }
  return `${quoted}, 'Segoe UI', Arial, sans-serif`
}

export function ptToDocxSize(pt: number): number {
  return Math.round(pt * 2)
}

export function ptToDocxSpacing(pt: number): number {
  return Math.round(pt * 20)
}

export function cmToDocxMargin(cm: number): number {
  return Math.round(cm * 567)
}

/** Text area width in twips (page width minus left/right margins). */
export function getContentWidthTwips(settings: CvSettings): number {
  const page = getPageDimensions(settings.pageSize ?? 'a4')
  const left = cmToDocxMargin(settings.pageMargins.left)
  const right = cmToDocxMargin(settings.pageMargins.right)
  return page.docxWidthTwips - left - right
}
