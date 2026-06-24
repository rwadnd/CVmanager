import { useMemo, useState } from 'react'
import type { CvProject } from '../types/cvProject'
import {
  getProjectDisplayName,
  getProjectSubtitle,
} from '../lib/cvProjectStorage'
import './CvLibraryScreen.css'

interface CvLibraryScreenProps {
  projects: CvProject[]
  onOpenProject: (projectId: string) => void
  onCreateProject: () => void
  onImportProject: () => void
  onDeleteProject: (projectId: string) => void
  onRenameProject: (projectId: string, name: string) => void
}

export function CvLibraryScreen({
  projects,
  onOpenProject,
  onCreateProject,
  onImportProject,
  onDeleteProject,
  onRenameProject,
}: CvLibraryScreenProps) {
  const sortedProjects = useMemo(
    () =>
      [...projects].sort(
        (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      ),
    [projects],
  )

  return (
    <div className="cv-library">
      <header className="cv-library-header">
        <div>
          <h1>CV Manager</h1>
          <p>Open a saved CV or start a new one. Settings are stored per CV; saved sections are shared.</p>
        </div>
        <div className="cv-library-header-actions">
          <button type="button" className="cv-library-import-btn" onClick={onImportProject}>
            Import CV
          </button>
          <button type="button" className="cv-library-create-btn" onClick={onCreateProject}>
            + New CV
          </button>
        </div>
      </header>

      {sortedProjects.length === 0 ? (
        <div className="cv-library-empty">
          <h2>No CVs yet</h2>
          <p>Create your first CV to get started.</p>
          <button type="button" className="cv-library-create-btn" onClick={onCreateProject}>
            Create CV
          </button>
        </div>
      ) : (
        <div className="cv-library-grid">
          {sortedProjects.map((project) => (
            <CvProjectCard
              key={project.id}
              project={project}
              onOpen={() => onOpenProject(project.id)}
              onDelete={() => onDeleteProject(project.id)}
              onRename={(name) => onRenameProject(project.id, name)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CvProjectCardProps {
  project: CvProject
  onOpen: () => void
  onDelete: () => void
  onRename: (name: string) => void
}

function CvProjectCard({ project, onOpen, onDelete, onRename }: CvProjectCardProps) {
  const [isRenaming, setIsRenaming] = useState(false)
  const [draftName, setDraftName] = useState(project.name)
  const displayName = getProjectDisplayName(project)
  const subtitle = getProjectSubtitle(project)

  const commitRename = () => {
    const nextName = draftName.trim() || 'Untitled CV'
    onRename(nextName)
    setIsRenaming(false)
  }

  const cancelRename = () => {
    setDraftName(project.name)
    setIsRenaming(false)
  }

  const handleDelete = () => {
    const confirmed = window.confirm(`Delete "${displayName}"? This cannot be undone.`)
    if (confirmed) {
      onDelete()
    }
  }

  return (
    <article className="cv-project-card">
      <button type="button" className="cv-project-card-open" onClick={onOpen}>
        <div className="cv-project-card-top">
          {isRenaming ? (
            <input
              className="cv-project-card-rename"
              value={draftName}
              autoFocus
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => setDraftName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  commitRename()
                }
                if (event.key === 'Escape') {
                  event.preventDefault()
                  cancelRename()
                }
              }}
              onBlur={commitRename}
            />
          ) : (
            <h2>{displayName}</h2>
          )}
          <p>{subtitle}</p>
        </div>
        <p className="cv-project-card-meta">Updated {formatUpdatedAt(project.updatedAt)}</p>
      </button>

      <div className="cv-project-card-actions">
        <button
          type="button"
          className="cv-project-card-action"
          onClick={() => {
            setDraftName(project.name || displayName)
            setIsRenaming(true)
          }}
        >
          Rename
        </button>
        <button type="button" className="cv-project-card-action cv-project-card-action--danger" onClick={handleDelete}>
          Delete
        </button>
      </div>
    </article>
  )
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'recently'
  }

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
