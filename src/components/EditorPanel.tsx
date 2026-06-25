import { useState } from 'react'
import type { CvDocument, CvHeader, CvSection, CvTemplate, SubSectionType } from '../types/cv'
import type { CvProject } from '../types/cvProject'
import type { CvSettings } from '../types/settings'
import type { CustomFont } from '../types/fonts'
import {
  createDefaultExpansionState,
  toggleExpanded,
  toggleHeaderExpanded,
} from '../lib/editorExpansion'
import type { EditorExpansionState } from '../lib/editorExpansion'
import { SectionsTab } from './SectionsTab'
import { SettingsTab } from './SettingsTab'
import { ExportTab } from './ExportTab'
import type { ImportedCvProject } from '../lib/cvProjectImportExport'
import {
  SavedContentTab,
  type SavedSectionTemplate,
  type SavedSubSectionTemplate,
} from './SavedContentTab'
import './EditorPanel.css'

type EditorTab = 'sections' | 'saved' | 'export' | 'settings'

interface EditorPanelProps {
  project: CvProject
  cv: CvDocument
  settings: CvSettings
  selectedTemplate: CvTemplate
  projectName: string
  onProjectNameChange: (name: string) => void
  onBackToLibrary: () => void
  onHeaderChange: (header: CvHeader) => void
  onSectionChange: (sectionId: string, section: CvSection) => void
  onReorderSections: (fromIndex: number, toIndex: number) => void
  onReorderSubSections: (sectionId: string, fromIndex: number, toIndex: number) => void
  onAddSection: () => void
  onRemoveSection: (sectionId: string) => void
  onAddSubSection: (sectionId: string, type: SubSectionType) => void
  onSaveSectionTemplate: (sectionId: string) => void
  onSaveSubSectionTemplate: (
    sectionId: string,
    subSectionId: string,
    name: string,
    group: string,
  ) => void
  savedSections: SavedSectionTemplate[]
  savedSubSections: SavedSubSectionTemplate[]
  savedSubSectionGroups: string[]
  onInsertSavedSection: (savedId: string) => void
  onInsertSavedSubSection: (savedId: string, sectionId: string) => void
  onUpdateSavedSubSection: (
    savedId: string,
    updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'group' | 'subSection'>>,
  ) => void
  onMoveSavedSubSection: (
    savedId: string,
    targetGroup: string,
    targetIndexInGroup?: number,
  ) => void
  onDeleteSavedSection: (savedId: string) => void
  onDeleteSavedSubSection: (savedId: string) => void
  onCreateSavedGroup: (name: string) => void
  onDeleteSavedGroup: (name: string) => void
  onSettingsChange: (settings: CvSettings) => void
  customFonts: CustomFont[]
  onCustomFontsChange: (fonts: CustomFont[]) => void
  onTemplateChange: (template: CvTemplate) => void
  onImportProject: (data: ImportedCvProject, mode: 'new' | 'replace') => void
}

export function EditorPanel({
  project,
  cv,
  settings,
  selectedTemplate,
  projectName,
  onProjectNameChange,
  onBackToLibrary,
  onHeaderChange,
  onSectionChange,
  onReorderSections,
  onReorderSubSections,
  onAddSection,
  onRemoveSection,
  onAddSubSection,
  onSaveSectionTemplate,
  onSaveSubSectionTemplate,
  savedSections,
  savedSubSections,
  savedSubSectionGroups,
  onInsertSavedSection,
  onInsertSavedSubSection,
  onUpdateSavedSubSection,
  onMoveSavedSubSection,
  onDeleteSavedSection,
  onDeleteSavedSubSection,
  onCreateSavedGroup,
  onDeleteSavedGroup,
  onSettingsChange,
  customFonts,
  onCustomFontsChange,
  onTemplateChange,
  onImportProject,
}: EditorPanelProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('sections')
  const [expansion, setExpansion] = useState<EditorExpansionState>(createDefaultExpansionState)

  const toggleSection = (sectionId: string) => {
    setExpansion((current) => toggleExpanded(current, 'sections', sectionId))
  }

  const toggleSubSection = (subSectionId: string) => {
    setExpansion((current) => toggleExpanded(current, 'subSections', subSectionId))
  }

  const toggleSavedSubSection = (savedId: string) => {
    setExpansion((current) => toggleExpanded(current, 'savedSubSections', savedId))
  }

  return (
    <div className="editor-panel">
      <header className="editor-header">
        <div className="editor-header-top">
          <button type="button" className="editor-back-btn" onClick={onBackToLibrary}>
            ← My CVs
          </button>
          <label className="editor-project-name">
            <span>CV name</span>
            <input
              type="text"
              value={projectName}
              placeholder="Untitled CV"
              onChange={(event) => onProjectNameChange(event.target.value)}
            />
          </label>
        </div>
        <h1>Editor</h1>
        <p>Build content and fine-tune document formatting for this CV.</p>
      </header>

      <nav className="editor-tabs" aria-label="Editor panels">
        <button
          type="button"
          className={activeTab === 'sections' ? 'active' : ''}
          onClick={() => setActiveTab('sections')}
        >
          Sections
        </button>
        <button
          type="button"
          className={activeTab === 'saved' ? 'active' : ''}
          onClick={() => setActiveTab('saved')}
        >
          Saved
        </button>
        <button
          type="button"
          className={activeTab === 'export' ? 'active' : ''}
          onClick={() => setActiveTab('export')}
        >
          Export
        </button>
        <button
          type="button"
          className={activeTab === 'settings' ? 'active' : ''}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
      </nav>

      <div className="editor-sections">
        {activeTab === 'sections' && (
          <SectionsTab
            cv={cv}
            expansion={expansion}
            onToggleHeader={() => setExpansion((current) => toggleHeaderExpanded(current))}
            onToggleSection={toggleSection}
            onToggleSubSection={toggleSubSection}
            onHeaderChange={onHeaderChange}
            onSectionChange={onSectionChange}
            onReorderSections={onReorderSections}
            onReorderSubSections={onReorderSubSections}
            onAddSection={onAddSection}
            onRemoveSection={onRemoveSection}
            onAddSubSection={onAddSubSection}
            onSaveSectionTemplate={onSaveSectionTemplate}
            onSaveSubSectionTemplate={onSaveSubSectionTemplate}
            savedSubSectionGroups={savedSubSectionGroups}
          />
        )}
        {activeTab === 'export' && (
          <ExportTab
            project={{ ...project, name: projectName, cv, settings, selectedTemplate }}
            customFonts={customFonts}
            onTemplateChange={onTemplateChange}
            onImportProject={onImportProject}
          />
        )}
        {activeTab === 'saved' && (
          <SavedContentTab
            currentSections={cv.sections}
            savedSections={savedSections}
            savedSubSections={savedSubSections}
            savedSubSectionGroups={savedSubSectionGroups}
            expansion={expansion}
            onToggleSavedSubSection={toggleSavedSubSection}
            onInsertSection={onInsertSavedSection}
            onInsertSubSection={onInsertSavedSubSection}
            onUpdateSavedSubSection={onUpdateSavedSubSection}
            onMoveSavedSubSection={onMoveSavedSubSection}
            onDeleteSavedSection={onDeleteSavedSection}
            onDeleteSavedSubSection={onDeleteSavedSubSection}
            onCreateSavedGroup={onCreateSavedGroup}
            onDeleteSavedGroup={onDeleteSavedGroup}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            customFonts={customFonts}
            onCustomFontsChange={onCustomFontsChange}
            onChange={onSettingsChange}
          />
        )}
      </div>
    </div>
  )
}
