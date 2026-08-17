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
  savedSubSectionGroups: string[]
  onSavedSectionsChange: (sections: SavedSectionTemplate[]) => void
  onSavedSubSectionsChange: (subSections: SavedSubSectionTemplate[]) => void
  onSavedSubSectionGroupsChange: (groups: string[]) => void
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
  savedSubSectionGroups,
  onSavedSectionsChange,
  onSavedSubSectionsChange,
  onSavedSubSectionGroupsChange,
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

  const saveSubSectionTemplate = (
    sectionId: string,
    subSectionId: string,
    name: string,
    group: string,
  ) => {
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
        group: group.trim() || 'General',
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
    updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'group' | 'subSection'>>,
  ) => {
    const normalizedUpdates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'group' | 'subSection'>> =
      { ...updates }
    if (updates.group !== undefined) {
      normalizedUpdates.group = updates.group.trim() || 'General'
    }
    onSavedSubSectionsChange(
      savedSubSections.map((item) =>
        item.id === savedId ? { ...item, ...normalizedUpdates } : item,
      ),
    )
  }

  const moveSavedSubSection = (
    savedId: string,
    targetGroup: string,
    targetIndexInGroup?: number,
  ) => {
    const fromIndex = savedSubSections.findIndex((item) => item.id === savedId)
    if (fromIndex < 0) {
      return
    }

    const movingItem = savedSubSections[fromIndex]
    const nextItem = { ...movingItem, group: targetGroup.trim() || 'General' }
    const sourceGroupIndex = getIndexInGroup(savedSubSections, fromIndex)
    const remaining = savedSubSections.filter((item) => item.id !== savedId)
    const normalizedTargetIndex = normalizeTargetIndexForMove({
      sourceGroup: movingItem.group,
      targetGroup: nextItem.group,
      sourceGroupIndex,
      targetIndexInGroup: targetIndexInGroup ?? Number.MAX_SAFE_INTEGER,
    })

    const insertIndex = getInsertIndexForGroupSlot(
      remaining,
      nextItem.group,
      normalizedTargetIndex,
    )

    onSavedSubSectionsChange([
      ...remaining.slice(0, insertIndex),
      nextItem,
      ...remaining.slice(insertIndex),
    ])
  }

  const createSavedGroup = (name: string) => {
    const normalized = name.trim()
    if (!normalized || savedSubSectionGroups.includes(normalized)) {
      return
    }
    onSavedSubSectionGroupsChange([...savedSubSectionGroups, normalized])
  }

  const deleteSavedGroup = (name: string) => {
    if (name === 'General') {
      return
    }
    onSavedSubSectionGroupsChange(savedSubSectionGroups.filter((group) => group !== name))
    onSavedSubSectionsChange(
      savedSubSections.map((item) => (item.group === name ? { ...item, group: 'General' } : item)),
    )
  }

  const updateCustomFonts = (fonts: CustomFont[]) => {
    const removed = customFonts.filter((font) => !fonts.some((next) => next.id === font.id))
    const renamedByOldName = new Map(
      fonts.flatMap((font) => {
        const previous = customFonts.find((current) => current.id === font.id)
        if (!previous || previous.familyName === font.familyName) {
          return []
        }
        return [[previous.familyName, font.familyName] as const]
      }),
    )
    onCustomFontsChange(fonts)

    if (removed.length === 0 && renamedByOldName.size === 0) {
      return
    }

    const removedNames = new Set(removed.map((font) => font.familyName))
    setSettingsWithHistory((current) => {
      let changed = false
      const nextFonts = { ...current.fonts }

      for (const key of Object.keys(nextFonts) as (keyof typeof nextFonts)[]) {
        const currentFamily = nextFonts[key].fontFamily
        const renamedTo = renamedByOldName.get(currentFamily)
        if (renamedTo) {
          nextFonts[key] = { ...nextFonts[key], fontFamily: renamedTo }
          changed = true
        } else if (removedNames.has(currentFamily)) {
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
          savedSubSectionGroups={savedSubSectionGroups}
          onInsertSavedSection={insertSavedSection}
          onInsertSavedSubSection={insertSavedSubSection}
          onUpdateSavedSubSection={updateSavedSubSection}
          onMoveSavedSubSection={moveSavedSubSection}
          onDeleteSavedSection={deleteSavedSection}
          onDeleteSavedSubSection={deleteSavedSubSection}
          onCreateSavedGroup={createSavedGroup}
          onDeleteSavedGroup={deleteSavedGroup}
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

function getInsertIndexForGroupSlot(
  items: SavedSubSectionTemplate[],
  group: string,
  targetIndexInGroup: number,
): number {
  let seenInGroup = 0
  let lastInGroup = -1

  for (let index = 0; index < items.length; index += 1) {
    if (items[index].group !== group) {
      continue
    }
    if (seenInGroup === targetIndexInGroup) {
      return index
    }
    seenInGroup += 1
    lastInGroup = index
  }

  if (lastInGroup >= 0) {
    return lastInGroup + 1
  }

  return items.length
}

function getIndexInGroup(items: SavedSubSectionTemplate[], absoluteIndex: number): number {
  const targetGroup = items[absoluteIndex]?.group
  if (!targetGroup) {
    return 0
  }
  let inGroupIndex = 0
  for (let index = 0; index < absoluteIndex; index += 1) {
    if (items[index].group === targetGroup) {
      inGroupIndex += 1
    }
  }
  return inGroupIndex
}

function normalizeTargetIndexForMove(args: {
  sourceGroup: string
  targetGroup: string
  sourceGroupIndex: number
  targetIndexInGroup: number
}): number {
  if (args.sourceGroup !== args.targetGroup) {
    return args.targetIndexInGroup
  }
  if (args.targetIndexInGroup > args.sourceGroupIndex) {
    return args.targetIndexInGroup - 1
  }
  return args.targetIndexInGroup
}
