import { collectReferencedCustomFonts } from './customFonts'
import { createCvProject, getProjectDisplayName } from './cvProjectStorage'
import { normalizeCvDocument } from './cvStorage'
import { mergeCustomFonts } from './fontStorage'
import { normalizeCvSettings } from './settingsStorage'
import { pickTextFile, saveText } from './saveFile'
import { stripInlineMarkup } from './inlineTextFormat'
import type { CvDocument, CvTemplate } from '../types/cv'
import type { CvProject } from '../types/cvProject'
import type { CustomFont } from '../types/fonts'
import type { CvSettings } from '../types/settings'

export const CV_PROJECT_EXPORT_FORMAT = 'cv-manager-project' as const
export const CV_PROJECT_EXPORT_VERSION = 1
export const CV_PROJECT_FILE_EXTENSION = '.cvm.json'

export interface CvProjectExportFile {
  format: typeof CV_PROJECT_EXPORT_FORMAT
  formatVersion: typeof CV_PROJECT_EXPORT_VERSION
  exportedAt: string
  name: string
  cv: CvDocument
  settings: CvSettings
  selectedTemplate: CvTemplate
  customFonts: CustomFont[]
}

export interface ImportedCvProject {
  name: string
  cv: CvDocument
  settings: CvSettings
  selectedTemplate: CvTemplate
  customFonts: CustomFont[]
}

export function getCvProjectExportFileName(project: CvProject): string {
  const base =
    project.name.trim() ||
    stripInlineMarkup(project.cv.header.fullName).trim() ||
    'cv'
  const slug =
    base
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase() || 'cv'
  return `${slug}${CV_PROJECT_FILE_EXTENSION}`
}

export function buildCvProjectExportFile(
  project: CvProject,
  customFonts: readonly CustomFont[],
): CvProjectExportFile {
  return {
    format: CV_PROJECT_EXPORT_FORMAT,
    formatVersion: CV_PROJECT_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    name: project.name.trim() || getProjectDisplayName(project),
    cv: structuredClone(project.cv),
    settings: structuredClone(project.settings),
    selectedTemplate: project.selectedTemplate,
    customFonts: collectReferencedCustomFonts(project.settings, customFonts).map((font) => ({
      ...font,
    })),
  }
}

export function parseCvProjectFile(content: string): ImportedCvProject {
  let parsed: unknown

  try {
    parsed = JSON.parse(content)
  } catch {
    throw new Error('The file is not valid JSON.')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Unrecognized CV project file.')
  }

  const record = parsed as Record<string, unknown>

  if (record.format === CV_PROJECT_EXPORT_FORMAT) {
    return normalizeImportedProject(record)
  }

  if (record.cv && record.settings) {
    return normalizeImportedProject({
      ...record,
      format: CV_PROJECT_EXPORT_FORMAT,
      formatVersion: CV_PROJECT_EXPORT_VERSION,
    })
  }

  throw new Error('Unrecognized CV project file.')
}

export async function exportCvProjectFile(
  project: CvProject,
  customFonts: readonly CustomFont[],
): Promise<boolean> {
  const payload = buildCvProjectExportFile(project, customFonts)
  const json = `${JSON.stringify(payload, null, 2)}\n`
  return saveText(json, getCvProjectExportFileName(project), 'application/json')
}

export async function pickAndImportCvProject(): Promise<ImportedCvProject | null> {
  const picked = await pickTextFile({
    accept: '.json,.cvm.json,application/json',
    extension: 'json',
    label: 'CV Manager project',
  })

  if (!picked) {
    return null
  }

  return parseCvProjectFile(picked.content)
}

export function createCvProjectFromImport(data: ImportedCvProject): CvProject {
  return createCvProject({
    name: data.name,
    cv: data.cv,
    settings: data.settings,
    selectedTemplate: data.selectedTemplate,
    freshIds: true,
  })
}

export function applyImportToProject(project: CvProject, data: ImportedCvProject): CvProject {
  const imported = createCvProjectFromImport(data)

  return {
    ...project,
    name: imported.name,
    cv: imported.cv,
    settings: imported.settings,
    selectedTemplate: imported.selectedTemplate,
    updatedAt: new Date().toISOString(),
  }
}

export function mergeImportedCustomFonts(
  existing: readonly CustomFont[],
  imported: readonly CustomFont[],
): CustomFont[] {
  return mergeCustomFonts(existing, imported)
}

function normalizeImportedProject(record: Record<string, unknown>): ImportedCvProject {
  const version = record.formatVersion
  if (typeof version === 'number' && version > CV_PROJECT_EXPORT_VERSION) {
    throw new Error('This file was created with a newer version of CV Manager.')
  }

  const cv = normalizeCvDocument(record.cv as Partial<CvDocument>)
  const settings = normalizeCvSettings(record.settings as Partial<CvSettings> | undefined)
  const selectedTemplate: CvTemplate =
    record.selectedTemplate === 'classic' ? 'classic' : 'modern'

  const name =
    typeof record.name === 'string' && record.name.trim()
      ? record.name.trim()
      : stripInlineMarkup(cv.header.fullName).trim() || 'Imported CV'

  const customFonts = normalizeImportedFonts(record.customFonts)

  return {
    name,
    cv,
    settings,
    selectedTemplate,
    customFonts,
  }
}

function normalizeImportedFonts(value: unknown): CustomFont[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter(isValidImportedFont)
}

function isValidImportedFont(value: unknown): value is CustomFont {
  if (!value || typeof value !== 'object') {
    return false
  }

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
