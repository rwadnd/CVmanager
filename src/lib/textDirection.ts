import type { PageMargins } from '../types/settings'
import type { CvSettings, TextDirection } from '../types/settings'
import { cmToDocxMargin } from './settingsStyle'

export function isRtl(settings: CvSettings): boolean {
  return (settings.textDirection ?? 'ltr') === 'rtl'
}

export function documentLang(settings: CvSettings): string {
  return isRtl(settings) ? 'ar' : 'en'
}

export function normalizeTextDirection(value: unknown): TextDirection {
  return value === 'rtl' ? 'rtl' : 'ltr'
}

export function getDocxPageMargins(pageMargins: PageMargins, rtl: boolean) {
  const top = cmToDocxMargin(pageMargins.top)
  const bottom = cmToDocxMargin(pageMargins.bottom)
  const left = cmToDocxMargin(pageMargins.left)
  const right = cmToDocxMargin(pageMargins.right)

  if (rtl) {
    return { top, bottom, left: right, right: left }
  }

  return { top, bottom, left, right }
}
