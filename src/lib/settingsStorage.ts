import { CONTENT_BEFORE_SPACING_KEYS } from './spacing'
import { defaultSettings } from '../data/defaultSettings'
import type { CvTemplate } from '../types/cv'
import type { CvSettings, SpacingSettings, TextStyleKey } from '../types/settings'
import { normalizeTextDirection } from './textDirection'

const SETTINGS_STORAGE_KEY = 'cv-manager.settings'

export interface PersistedEditorSettings {
  settings: CvSettings
  selectedTemplate: CvTemplate
}

export function loadPersistedSettings(): PersistedEditorSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) {
      return { settings: defaultSettings, selectedTemplate: 'modern' }
    }

    const parsed = JSON.parse(raw) as Partial<PersistedEditorSettings>
    return {
      settings: mergeSettings(defaultSettings, parsed.settings),
      selectedTemplate: parsed.selectedTemplate === 'classic' ? 'classic' : 'modern',
    }
  } catch {
    return { settings: defaultSettings, selectedTemplate: 'modern' }
  }
}

export function savePersistedSettings(data: PersistedEditorSettings): void {
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(data))
}

type LegacySpacing = Partial<SpacingSettings> & {
  sectionHeaderAfter?: number
  sectionBodyBefore?: number
  subSectionBefore?: number
  entryBefore?: number
  entryContextAfter?: number
  listItemAfter?: number
}

function mergeSpacing(
  base: SpacingSettings,
  stored?: Partial<SpacingSettings>,
): SpacingSettings {
  const merged: SpacingSettings = { ...base, ...stored }
  const legacy = stored as LegacySpacing | undefined

  if (stored?.sectionAfter === undefined && legacy?.sectionHeaderAfter !== undefined) {
    merged.sectionAfter = legacy.sectionHeaderAfter
  }

  if (stored?.contextAfter === undefined && legacy?.entryContextAfter !== undefined) {
    merged.contextAfter = legacy.entryContextAfter
  }

  if (stored?.bulletAfter === undefined && legacy?.listItemAfter !== undefined) {
    merged.bulletAfter = legacy.listItemAfter
  }

  if (stored?.bulletBetween === undefined) {
    merged.bulletBetween = merged.bulletAfter
  }

  const legacyBefore =
    legacy?.subSectionBefore ?? legacy?.entryBefore ?? legacy?.sectionBodyBefore

  if (legacyBefore !== undefined) {
    for (const key of CONTENT_BEFORE_SPACING_KEYS) {
      if (stored?.[key] === undefined) {
        merged[key] = legacyBefore
      }
    }
  }

  if (stored?.paragraphBefore === undefined && legacy?.sectionBodyBefore !== undefined) {
    merged.paragraphBefore = legacy.sectionBodyBefore
  }

  if (stored?.headerAfter === undefined && legacy?.sectionHeaderAfter !== undefined) {
    merged.headerAfter = legacy.sectionHeaderAfter
  }

  return merged
}

export function normalizeCvSettings(stored?: Partial<CvSettings>): CvSettings {
  return mergeSettings(defaultSettings, stored)
}

function mergeSettings(base: CvSettings, stored?: Partial<CvSettings>): CvSettings {
  if (!stored) {
    return base
  }

  const fontKeys = Object.keys(base.fonts) as TextStyleKey[]
  const fonts = { ...base.fonts }

  for (const key of fontKeys) {
    if (stored.fonts?.[key]) {
      fonts[key] = { ...base.fonts[key], ...stored.fonts[key] }
    }
  }

  return {
    pageSize: stored.pageSize === 'letter' ? 'letter' : base.pageSize,
    textDirection: normalizeTextDirection(stored.textDirection),
    pageMargins: { ...base.pageMargins, ...stored.pageMargins },
    fonts,
    spacing: mergeSpacing(base.spacing, stored.spacing),
  }
}
