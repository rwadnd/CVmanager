import type { CustomFont } from '../types/fonts'

const CUSTOM_FONTS_STORAGE_KEY = 'cv-manager.custom-fonts'
export const MAX_CUSTOM_FONT_BYTES = 3 * 1024 * 1024

export function loadCustomFonts(): CustomFont[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CustomFont[]
    return Array.isArray(parsed) ? parsed.filter(isValidCustomFont) : []
  } catch {
    return []
  }
}

export function saveCustomFonts(fonts: CustomFont[]): void {
  window.localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(fonts))
}

export function mergeCustomFonts(
  existing: readonly CustomFont[],
  imported: readonly CustomFont[],
): CustomFont[] {
  const merged = new Map(existing.map((font) => [font.familyName.toLowerCase(), font]))

  for (const font of imported) {
    const key = font.familyName.toLowerCase()
    if (!merged.has(key)) {
      merged.set(key, font)
    }
  }

  return [...merged.values()]
}

function isValidCustomFont(value: unknown): value is CustomFont {
  if (!value || typeof value !== 'object') return false
  const font = value as CustomFont
  return (
    typeof font.id === 'string' &&
    typeof font.familyName === 'string' &&
    typeof font.fileName === 'string' &&
    typeof font.format === 'string' &&
    typeof font.dataBase64 === 'string' &&
    typeof font.embeddable === 'boolean'
  )
}
