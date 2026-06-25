import { useEffect, useState } from 'react'
import './App.css'
import { CvEditorView } from './components/CvEditorView'
import { CvLibraryScreen } from './components/CvLibraryScreen'
import type {
  SavedSectionTemplate,
  SavedSubSectionTemplate,
} from './components/SavedContentTab'
import {
  createEmptyCvProject,
  loadCvProjects,
  saveCvProjects,
  touchCvProject,
} from './lib/cvProjectStorage'
import {
  applyImportToProject,
  createCvProjectFromImport,
  mergeImportedCustomFonts,
  pickAndImportCvProject,
  type ImportedCvProject,
} from './lib/cvProjectImportExport'
import { loadCustomFonts, saveCustomFonts } from './lib/fontStorage'
import { normalizeSubSection } from './lib/cvStorage'
import type { CvProject } from './types/cvProject'
import type { CustomFont } from './types/fonts'

const SAVED_SECTIONS_STORAGE_KEY = 'cv-manager.saved-sections'
const SAVED_SUBSECTIONS_STORAGE_KEY = 'cv-manager.saved-subsections'
const SAVED_SUBSECTION_GROUPS_STORAGE_KEY = 'cv-manager.saved-subsection-groups'

type AppScreen = 'library' | 'editor'

function App() {
  const [screen, setScreen] = useState<AppScreen>('library')
  const [projects, setProjects] = useState<CvProject[]>(() => loadCvProjects())
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [savedSections, setSavedSections] = useState<SavedSectionTemplate[]>(() =>
    readJsonStorage<SavedSectionTemplate[]>(SAVED_SECTIONS_STORAGE_KEY, []),
  )
  const [savedSubSections, setSavedSubSections] = useState<SavedSubSectionTemplate[]>(() =>
    migrateSavedSubSections(
      readJsonStorage<SavedSubSectionTemplate[]>(SAVED_SUBSECTIONS_STORAGE_KEY, []),
    ),
  )
  const [savedSubSectionGroups, setSavedSubSectionGroups] = useState<string[]>(() =>
    migrateSavedSubSectionGroups(
      readJsonStorage<string[]>(SAVED_SUBSECTION_GROUPS_STORAGE_KEY, ['General']),
    ),
  )
  const [customFonts, setCustomFonts] = useState<CustomFont[]>(loadCustomFonts)

  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null

  useEffect(() => {
    saveCvProjects(projects)
  }, [projects])

  useEffect(() => {
    window.localStorage.setItem(SAVED_SECTIONS_STORAGE_KEY, JSON.stringify(savedSections))
  }, [savedSections])

  useEffect(() => {
    window.localStorage.setItem(SAVED_SUBSECTIONS_STORAGE_KEY, JSON.stringify(savedSubSections))
  }, [savedSubSections])

  useEffect(() => {
    const groups = ensureGeneralGroup(savedSubSectionGroups)
    window.localStorage.setItem(SAVED_SUBSECTION_GROUPS_STORAGE_KEY, JSON.stringify(groups))
  }, [savedSubSectionGroups])

  useEffect(() => {
    const discovered = savedSubSections
      .map((template) => template.group.trim())
      .filter((group) => group.length > 0)
    if (discovered.length === 0) {
      return
    }
    setSavedSubSectionGroups((current) =>
      ensureGeneralGroup([...new Set([...current, ...discovered])]),
    )
  }, [savedSubSections])

  useEffect(() => {
    saveCustomFonts(customFonts)
  }, [customFonts])

  const openProject = (projectId: string) => {
    setActiveProjectId(projectId)
    setScreen('editor')
  }

  const createProject = () => {
    const project = createEmptyCvProject()
    setProjects((current) => [...current, project])
    setActiveProjectId(project.id)
    setScreen('editor')
  }

  const updateProject = (projectId: string, nextProject: CvProject) => {
    setProjects((current) =>
      current.map((project) => (project.id === projectId ? touchCvProject(nextProject) : project)),
    )
  }

  const renameProject = (projectId: string, name: string) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === projectId ? touchCvProject({ ...project, name }) : project,
      ),
    )
  }

  const deleteProject = (projectId: string) => {
    setProjects((current) => current.filter((project) => project.id !== projectId))
    if (activeProjectId === projectId) {
      setActiveProjectId(null)
      setScreen('library')
    }
  }

  const backToLibrary = () => {
    setScreen('library')
  }

  const importProject = (data: ImportedCvProject, mode: 'new' | 'replace') => {
    setCustomFonts((current) => mergeImportedCustomFonts(current, data.customFonts))

    if (mode === 'new') {
      const project = createCvProjectFromImport(data)
      setProjects((current) => [...current, project])
      setActiveProjectId(project.id)
      setScreen('editor')
      return
    }

    if (!activeProjectId) {
      return
    }

    setProjects((current) =>
      current.map((project) =>
        project.id === activeProjectId ? applyImportToProject(project, data) : project,
      ),
    )
  }

  const importProjectFromLibrary = async () => {
    try {
      const imported = await pickAndImportCvProject()
      if (!imported) {
        return
      }
      importProject(imported, 'new')
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Import failed.')
    }
  }

  if (screen === 'library') {
    return (
      <CvLibraryScreen
        projects={projects}
        onOpenProject={openProject}
        onCreateProject={createProject}
        onDeleteProject={deleteProject}
        onRenameProject={renameProject}
        onImportProject={importProjectFromLibrary}
      />
    )
  }

  if (!activeProject) {
    return (
      <CvLibraryScreen
        projects={projects}
        onOpenProject={openProject}
        onCreateProject={createProject}
        onDeleteProject={deleteProject}
        onRenameProject={renameProject}
        onImportProject={importProjectFromLibrary}
      />
    )
  }

  return (
    <CvEditorView
      project={activeProject}
      onProjectChange={(nextProject) => updateProject(activeProject.id, nextProject)}
      onBackToLibrary={backToLibrary}
      savedSections={savedSections}
      savedSubSections={savedSubSections}
      onSavedSectionsChange={setSavedSections}
      onSavedSubSectionsChange={setSavedSubSections}
      savedSubSectionGroups={savedSubSectionGroups}
      onSavedSubSectionGroupsChange={setSavedSubSectionGroups}
      customFonts={customFonts}
      onCustomFontsChange={setCustomFonts}
      onImportProject={importProject}
    />
  )
}

export default App

function migrateSavedSubSections(templates: SavedSubSectionTemplate[]): SavedSubSectionTemplate[] {
  return templates
    .map((template) => {
      const subSection = normalizeSubSection(template.subSection)
      if (!subSection) {
        return null
      }

      return {
        ...template,
        group: template.group?.trim() || 'General',
        subSection,
      }
    })
    .filter((template): template is SavedSubSectionTemplate => template !== null)
}

function migrateSavedSubSectionGroups(groups: string[]): string[] {
  const normalized = groups
    .map((group) => group.trim())
    .filter((group) => group.length > 0)
  return ensureGeneralGroup([...new Set(normalized)])
}

function ensureGeneralGroup(groups: string[]): string[] {
  return groups.includes('General') ? groups : ['General', ...groups]
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key)
    if (!value) {
      return fallback
    }
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}
