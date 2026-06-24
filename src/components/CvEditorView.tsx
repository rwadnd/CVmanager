import { useCallback, useEffect, useState } from 'react'
import { CvPreview } from './CvPreview'
import type {
  SavedSectionTemplate,
  SavedSubSectionTemplate,
} from './SavedContentTab'
import { EditorPanel } from './EditorPanel'
import { createSection, createSubSection } from '../lib/cvDefaults'
import { createId } from '../lib/id'
import { reorderArray } from '../lib/reorder'
import { touchCvProject } from '../lib/cvProjectStorage'
import type { CvDocument, CvHeader, CvSection, CvTemplate, SubSectionType } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings } from '../types/settings'
import type { CvProject } from '../types/cvProject'
import type { ImportedCvProject } from '../lib/cvProjectImportExport'
import '../App.css'

const HISTORY_LIMIT = 10

interface EditorSnapshot {
  cv: CvDocument
  settings: CvSettings
  selectedTemplate: CvTemplate
}

interface CvEditorViewProps {
  project: CvProject
  onProjectChange: (project: CvProject) => void
  onBackToLibrary: () => void
  savedSections: SavedSectionTemplate[]
  savedSubSections: SavedSubSectionTemplate[]
  onSavedSectionsChange: (sections: SavedSectionTemplate[]) => void
  onSavedSubSectionsChange: (subSections: SavedSubSectionTemplate[]) => void
  customFonts: CustomFont[]
  onCustomFontsChange: (fonts: CustomFont[]) => void
  onImportProject: (data: ImportedCvProject, mode: 'new' | 'replace') => void
}

export function CvEditorView({
  project,
  onProjectChange,
  onBackToLibrary,
  savedSections,
  savedSubSections,
  onSavedSectionsChange,
  onSavedSubSectionsChange,
  customFonts,
  onCustomFontsChange,
  onImportProject,
}: CvEditorViewProps) {
  const { cv, settings, selectedTemplate } = project
  const [, setUndoStack] = useState<EditorSnapshot[]>([])
  const [, setRedoStack] = useState<EditorSnapshot[]>([])

  useEffect(() => {
    setUndoStack([])
    setRedoStack([])
  }, [project.id])

  const commitProject = useCallback(
    (updater: (current: CvProject) => CvProject) => {
      const next = updater(project)
      if (next === project) {
        return
      }
      onProjectChange(touchCvProject(next))
    },
    [onProjectChange, project],
  )

  const pushUndoSnapshot = useCallback((snapshot: EditorSnapshot) => {
    setUndoStack((current) => {
      const next = [...current, snapshot]
      if (next.length > HISTORY_LIMIT) {
        next.shift()
      }
      return next
    })
    setRedoStack([])
  }, [])

  const setCvWithHistory = useCallback(
    (updater: CvDocument | ((current: CvDocument) => CvDocument)) => {
      commitProject((current) => {
        const nextCv =
          typeof updater === 'function'
            ? (updater as (value: CvDocument) => CvDocument)(current.cv)
            : updater

        if (nextCv === current.cv) {
          return current
        }

        pushUndoSnapshot({
          cv: current.cv,
          settings: current.settings,
          selectedTemplate: current.selectedTemplate,
        })

        return { ...current, cv: nextCv }
      })
    },
    [commitProject, pushUndoSnapshot],
  )

  const setSettingsWithHistory = useCallback(
    (updater: CvSettings | ((current: CvSettings) => CvSettings)) => {
      commitProject((current) => {
        const nextSettings =
          typeof updater === 'function'
            ? (updater as (value: CvSettings) => CvSettings)(current.settings)
            : updater

        if (nextSettings === current.settings) {
          return current
        }

        pushUndoSnapshot({
          cv: current.cv,
          settings: current.settings,
          selectedTemplate: current.selectedTemplate,
        })

        return { ...current, settings: nextSettings }
      })
    },
    [commitProject, pushUndoSnapshot],
  )

  const setTemplateWithHistory = useCallback(
    (template: CvTemplate) => {
      if (template === project.selectedTemplate) {
        return
      }

      pushUndoSnapshot({
        cv: project.cv,
        settings: project.settings,
        selectedTemplate: project.selectedTemplate,
      })

      commitProject((current) => ({ ...current, selectedTemplate: template }))
    },
    [commitProject, project, pushUndoSnapshot],
  )

  const undo = useCallback(() => {
    setUndoStack((currentUndo) => {
      if (currentUndo.length === 0) {
        return currentUndo
      }

      const previous = currentUndo[currentUndo.length - 1]
      const currentSnapshot: EditorSnapshot = {
        cv: project.cv,
        settings: project.settings,
        selectedTemplate: project.selectedTemplate,
      }

      setRedoStack((currentRedo) => {
        const nextRedo = [currentSnapshot, ...currentRedo]
        if (nextRedo.length > HISTORY_LIMIT) {
          nextRedo.pop()
        }
        return nextRedo
      })

      onProjectChange(
        touchCvProject({
          ...project,
          cv: previous.cv,
          settings: previous.settings,
          selectedTemplate: previous.selectedTemplate,
        }),
      )

      return currentUndo.slice(0, -1)
    })
  }, [onProjectChange, project])

  const redo = useCallback(() => {
    setRedoStack((currentRedo) => {
      if (currentRedo.length === 0) {
        return currentRedo
      }

      const [next, ...restRedo] = currentRedo
      const currentSnapshot: EditorSnapshot = {
        cv: project.cv,
        settings: project.settings,
        selectedTemplate: project.selectedTemplate,
      }

      setUndoStack((currentUndo) => {
        const nextUndo = [...currentUndo, currentSnapshot]
        if (nextUndo.length > HISTORY_LIMIT) {
          nextUndo.shift()
        }
        return nextUndo
      })

      onProjectChange(
        touchCvProject({
          ...project,
          cv: next.cv,
          settings: next.settings,
          selectedTemplate: next.selectedTemplate,
        }),
      )

      return restRedo
    })
  }, [onProjectChange, project])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isModifierPressed = event.ctrlKey || event.metaKey
      if (!isModifierPressed) {
        return
      }

      const target = event.target as HTMLElement | null
      const isTypingTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable === true

      if (isTypingTarget) {
        return
      }

      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
        return
      }

      if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [redo, undo])

  const updateHeader = (header: CvHeader) => {
    setCvWithHistory((current) => ({ ...current, header }))
  }

  const updateSection = (sectionId: string, section: CvSection) => {
    setCvWithHistory((current) => ({
      ...current,
      sections: current.sections.map((item) => (item.id === sectionId ? section : item)),
    }))
  }

  const addSection = () => {
    setCvWithHistory((current) => ({
      ...current,
      sections: [...current.sections, createSection()],
    }))
  }

  const removeSection = (sectionId: string) => {
    setCvWithHistory((current) => ({
      ...current,
      sections: current.sections.filter((section) => section.id !== sectionId),
    }))
  }

  const addSubSection = (sectionId: string, type: SubSectionType) => {
    setCvWithHistory((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId
          ? { ...section, subSections: [...section.subSections, createSubSection(type)] }
          : section,
      ),
    }))
  }

  const reorderSections = (fromIndex: number, toIndex: number) => {
    setCvWithHistory((current) => ({
      ...current,
      sections: reorderArray(current.sections, fromIndex, toIndex),
    }))
  }

  const reorderSubSections = (sectionId: string, fromIndex: number, toIndex: number) => {
    setCvWithHistory((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId
          ? { ...section, subSections: reorderArray(section.subSections, fromIndex, toIndex) }
          : section,
      ),
    }))
  }

  const saveSectionTemplate = (sectionId: string) => {
    const section = cv.sections.find((item) => item.id === sectionId)
    if (!section) {
      return
    }

    const snapshot = cloneSectionAsTemplate(section)
    const normalizedName = section.header.trim() || 'Saved section'
    onSavedSectionsChange([
      {
        id: createId('saved-section'),
        name: normalizedName,
        section: snapshot,
      },
      ...savedSections,
    ])
  }

  const saveSubSectionTemplate = (sectionId: string, subSectionId: string, name: string) => {
    const section = cv.sections.find((item) => item.id === sectionId)
    const subSection = section?.subSections.find((item) => item.id === subSectionId)
    if (!section || !subSection) {
      return
    }

    const normalizedName = name.trim()
    if (!normalizedName) {
      return
    }

    onSavedSubSectionsChange([
      {
        id: createId('saved-sub'),
        name: normalizedName,
        subSection: cloneSubSectionAsTemplate(subSection),
      },
      ...savedSubSections,
    ])
  }

  const insertSavedSection = (savedId: string) => {
    const template = savedSections.find((item) => item.id === savedId)
    if (!template) {
      return
    }

    const newSection = cloneSectionWithFreshIds(template.section)
    setCvWithHistory((current) => ({
      ...current,
      sections: [...current.sections, newSection],
    }))
  }

  const insertSavedSubSection = (savedId: string, targetSectionId: string) => {
    if (!targetSectionId) {
      return
    }

    const template = savedSubSections.find((item) => item.id === savedId)
    if (!template) {
      return
    }

    setCvWithHistory((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === targetSectionId
          ? {
              ...section,
              subSections: [...section.subSections, cloneSubSectionWithFreshId(template.subSection)],
            }
          : section,
      ),
    }))
  }

  const deleteSavedSection = (savedId: string) => {
    onSavedSectionsChange(savedSections.filter((item) => item.id !== savedId))
  }

  const deleteSavedSubSection = (savedId: string) => {
    onSavedSubSectionsChange(savedSubSections.filter((item) => item.id !== savedId))
  }

  const updateSavedSubSection = (
    savedId: string,
    updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'subSection'>>,
  ) => {
    onSavedSubSectionsChange(
      savedSubSections.map((item) => (item.id === savedId ? { ...item, ...updates } : item)),
    )
  }

  const reorderSavedSubSections = (fromIndex: number, toIndex: number) => {
    onSavedSubSectionsChange(reorderArray(savedSubSections, fromIndex, toIndex))
  }

  const updateCustomFonts = (fonts: CustomFont[]) => {
    const removed = customFonts.filter((font) => !fonts.some((next) => next.id === font.id))
    onCustomFontsChange(fonts)

    if (removed.length === 0) {
      return
    }

    const removedNames = new Set(removed.map((font) => font.familyName))
    setSettingsWithHistory((current) => {
      let changed = false
      const nextFonts = { ...current.fonts }

      for (const key of Object.keys(nextFonts) as (keyof typeof nextFonts)[]) {
        if (removedNames.has(nextFonts[key].fontFamily)) {
          nextFonts[key] = { ...nextFonts[key], fontFamily: 'Calibri' }
          changed = true
        }
      }

      return changed ? { ...current, fonts: nextFonts } : current
    })
  }

  const updateProjectName = (name: string) => {
    commitProject((current) => ({ ...current, name: name.trim() || 'Untitled CV' }))
  }

  return (
    <div className="app-layout">
      <aside className="pane pane-preview">
        <CvPreview
          cv={cv}
          settings={settings}
          customFonts={customFonts}
          onSettingsChange={setSettingsWithHistory}
        />
      </aside>
      <aside className="pane pane-editor">
        <EditorPanel
          project={project}
          cv={cv}
          settings={settings}
          selectedTemplate={selectedTemplate}
          projectName={project.name}
          onProjectNameChange={updateProjectName}
          onBackToLibrary={onBackToLibrary}
          onHeaderChange={updateHeader}
          onSectionChange={updateSection}
          onReorderSections={reorderSections}
          onReorderSubSections={reorderSubSections}
          onAddSection={addSection}
          onRemoveSection={removeSection}
          onAddSubSection={addSubSection}
          onSaveSectionTemplate={saveSectionTemplate}
          onSaveSubSectionTemplate={saveSubSectionTemplate}
          savedSections={savedSections}
          savedSubSections={savedSubSections}
          onInsertSavedSection={insertSavedSection}
          onInsertSavedSubSection={insertSavedSubSection}
          onUpdateSavedSubSection={updateSavedSubSection}
          onReorderSavedSubSections={reorderSavedSubSections}
          onDeleteSavedSection={deleteSavedSection}
          onDeleteSavedSubSection={deleteSavedSubSection}
          onSettingsChange={setSettingsWithHistory}
          customFonts={customFonts}
          onCustomFontsChange={updateCustomFonts}
          onTemplateChange={setTemplateWithHistory}
          onImportProject={onImportProject}
        />
      </aside>
    </div>
  )
}

function cloneSectionWithFreshIds(section: CvSection): CvSection {
  return {
    ...section,
    id: createId('section'),
    subSections: section.subSections.map((subSection) => cloneSubSectionWithFreshId(subSection)),
  }
}

function cloneSubSectionWithFreshId(subSection: CvSection['subSections'][number]) {
  return { ...subSection, id: createId('sub') }
}

function cloneSectionAsTemplate(section: CvSection): CvSection {
  return {
    ...section,
    subSections: section.subSections.map((subSection) => cloneSubSectionAsTemplate(subSection)),
  }
}

function cloneSubSectionAsTemplate(subSection: CvSection['subSections'][number]) {
  return { ...subSection }
}
