import { defaultSettings } from '../data/defaultSettings'
import { getBundledDefaultSnapshot } from '../data/defaultProject'
import {
  cloneCvDocument,
  cloneCvDocumentWithFreshIds,
  createEmptyCvDocument,
} from './cvDefaults'
import { createId } from './id'
import { normalizeCvDocument } from './cvStorage'
import { normalizeCvSettings } from './settingsStorage'
import { stripInlineMarkup } from './inlineTextFormat'
import type { CvDocument, CvTemplate } from '../types/cv'
import type { CvSettings } from '../types/settings'
import type { CvProject } from '../types/cvProject'

const PROJECTS_STORAGE_KEY = 'cv-manager.projects'
const LEGACY_CV_STORAGE_KEY = 'cv-manager.cv'

export function loadCvProjects(): CvProject[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .map(normalizeCvProject)
          .filter((project): project is CvProject => project !== null)
      }
    }
  } catch {
    // fall through
  }

  if (window.localStorage.getItem(LEGACY_CV_STORAGE_KEY)) {
    return [createProjectFromLegacyStorage()]
  }

  return [createEmptyCvProject()]
}

export function saveCvProjects(projects: CvProject[]): void {
  window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects))
}

/** Blank CV for the "+ New CV" action. */
export function createEmptyCvProject(): CvProject {
  const now = new Date().toISOString()

  return {
    id: createId('cv'),
    name: 'Untitled CV',
    cv: createEmptyCvDocument(),
    settings: structuredClone(defaultSettings),
    selectedTemplate: 'modern',
    createdAt: now,
    updatedAt: now,
  }
}

export function createCvProject(options: {
  name?: string
  cv: CvDocument
  settings?: CvSettings
  selectedTemplate?: CvTemplate
  freshIds?: boolean
}): CvProject {
  const now = new Date().toISOString()
  const freshIds = options.freshIds ?? true

  const cv = freshIds ? cloneCvDocumentWithFreshIds(options.cv) : cloneCvDocument(options.cv)

  return {
    id: createId('cv'),
    name: options.name?.trim() || 'Untitled CV',
    cv,
    settings: structuredClone(options.settings ?? defaultSettings),
    selectedTemplate: options.selectedTemplate ?? 'modern',
    createdAt: now,
    updatedAt: now,
  }
}

export function touchCvProject(project: CvProject): CvProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
  }
}

export function getProjectDisplayName(project: CvProject): string {
  const name = project.name.trim()
  if (name && name !== 'Untitled CV') {
    return name
  }

  const fromHeader = stripInlineMarkup(project.cv.header.fullName).trim()
  if (fromHeader) {
    return fromHeader
  }

  return 'Untitled CV'
}

export function getProjectSubtitle(project: CvProject): string {
  const title = stripInlineMarkup(project.cv.header.title).trim()
  if (title) {
    return title
  }

  const sectionCount = project.cv.sections.length
  if (sectionCount === 0) {
    return 'No sections yet'
  }

  return `${sectionCount} section${sectionCount === 1 ? '' : 's'}`
}

function createProjectFromLegacyStorage(): CvProject {
  const legacyCv = normalizeCvDocument(
    JSON.parse(window.localStorage.getItem(LEGACY_CV_STORAGE_KEY) ?? '{}') as Partial<CvDocument>,
  )
  const legacySettingsRaw = window.localStorage.getItem('cv-manager.settings')
  let settings = getBundledDefaultSnapshot().settings
  let selectedTemplate: CvTemplate = 'modern'

  if (legacySettingsRaw) {
    try {
      const parsed = JSON.parse(legacySettingsRaw) as {
        settings?: Partial<CvSettings>
        selectedTemplate?: CvTemplate
      }
      settings = normalizeCvSettings(parsed.settings)
      selectedTemplate = parsed.selectedTemplate === 'classic' ? 'classic' : 'modern'
    } catch {
      // keep bundled defaults
    }
  }

  const name = stripInlineMarkup(legacyCv.header.fullName).trim() || 'My CV'

  return createCvProject({
    name,
    cv: legacyCv,
    settings,
    selectedTemplate,
    freshIds: false,
  })
}

function normalizeCvProject(value: unknown): CvProject | null {
  if (!value || typeof value !== 'object') {
    return null
  }

  const raw = value as Partial<CvProject>
  if (typeof raw.id !== 'string') {
    return null
  }

  const cv = raw.cv ? normalizeCvDocument(raw.cv) : createEmptyCvDocument()

  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : 'Untitled CV',
    cv,
    settings: normalizeCvSettings(raw.settings),
    selectedTemplate: raw.selectedTemplate === 'classic' ? 'classic' : 'modern',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  }
}
