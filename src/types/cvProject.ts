import type { CvDocument, CvTemplate } from './cv'
import type { CvSettings } from './settings'

export interface CvProject {
  id: string
  name: string
  cv: CvDocument
  settings: CvSettings
  selectedTemplate: CvTemplate
  createdAt: string
  updatedAt: string
}
