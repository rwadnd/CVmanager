import type { CvTemplate } from '../types/cv'
import type { CvSettings } from '../types/settings'
import { defaultCv } from './defaultCv'
import { defaultSettings } from './defaultSettings'

export const defaultTemplate: CvTemplate = 'modern'

export interface DefaultProjectSnapshot {
  cv: typeof defaultCv
  settings: CvSettings
  selectedTemplate: CvTemplate
}

export function getBundledDefaultSnapshot(): DefaultProjectSnapshot {
  return {
    cv: defaultCv,
    settings: structuredClone(defaultSettings),
    selectedTemplate: defaultTemplate,
  }
}
