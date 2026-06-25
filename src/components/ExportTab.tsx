import { useState } from 'react'
import type { CvTemplate } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvProject } from '../types/cvProject'
import {
  EXPORT_FORMATS,
  canExportCv,
  exportCv,
  getCvExportBaseName,
  type ExportFormatId,
} from '../lib/cvExport'
import {
  CV_PROJECT_FILE_EXTENSION,
  exportCvProjectFile,
  getCvProjectExportFileName,
  pickAndImportCvProject,
  type ImportedCvProject,
} from '../lib/cvProjectImportExport'
import './ExportTab.css'

interface ExportTabProps {
  project: CvProject
  customFonts: CustomFont[]
  onTemplateChange: (template: CvTemplate) => void
  onImportProject: (data: ImportedCvProject, mode: 'new' | 'replace') => void
}

export function ExportTab({
  project,
  customFonts,
  onTemplateChange,
  onImportProject,
}: ExportTabProps) {
  const { cv, settings, selectedTemplate } = project
  const [selectedFormat, setSelectedFormat] = useState<ExportFormatId>('docx')
  const [isExporting, setIsExporting] = useState(false)
  const [isExportingProject, setIsExportingProject] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [projectError, setProjectError] = useState<string | null>(null)

  const exportReady = canExportCv(cv)
  const selectedOption = EXPORT_FORMATS.find((format) => format.id === selectedFormat) ?? EXPORT_FORMATS[0]
  const fileName = `${getCvExportBaseName(cv, selectedTemplate)}${selectedOption.extension}`
  const projectFileName = getCvProjectExportFileName(project)

  const handleExport = async () => {
    if (!exportReady || isExporting) {
      return
    }

    setIsExporting(true)
    setError(null)

    try {
      await exportCv(selectedFormat, cv, settings, customFonts, selectedTemplate)
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'Export failed.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportProject = async () => {
    if (isExportingProject) {
      return
    }

    setIsExportingProject(true)
    setProjectError(null)

    try {
      await exportCvProjectFile(project, customFonts)
    } catch (exportError) {
      setProjectError(exportError instanceof Error ? exportError.message : 'Project export failed.')
    } finally {
      setIsExportingProject(false)
    }
  }

  const handleImport = async (mode: 'new' | 'replace') => {
    if (isImporting) {
      return
    }

    if (mode === 'replace') {
      const confirmed = window.confirm(
        'Replace this CV with the imported file? Your current content and settings will be overwritten.',
      )
      if (!confirmed) {
        return
      }
    }

    setIsImporting(true)
    setProjectError(null)

    try {
      const imported = await pickAndImportCvProject()
      if (!imported) {
        return
      }

      onImportProject(imported, mode)
    } catch (importError) {
      setProjectError(importError instanceof Error ? importError.message : 'Import failed.')
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <>
      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Export CV</h2>
            <p>Download your CV in the format that fits how you want to share it.</p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="export-format-list">
            {EXPORT_FORMATS.map((format) => (
              <label
                key={format.id}
                className={`export-format-option ${selectedFormat === format.id ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="export-format"
                  value={format.id}
                  checked={selectedFormat === format.id}
                  onChange={() => setSelectedFormat(format.id)}
                />
                <div className="export-format-copy">
                  <span className="export-format-label">
                    {format.label}
                    <span className="export-format-ext">{format.extension}</span>
                  </span>
                  <span className="export-format-description">{format.description}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="export-meta">
            <span className="export-meta-label">File name</span>
            <code className="export-file-name">{fileName}</code>
          </div>

          {!exportReady && (
            <p className="export-hint">
              Add your name and at least one enabled section with content before exporting.
            </p>
          )}

          {error && <p className="export-error">{error}</p>}

          <button
            type="button"
            className="export-btn"
            onClick={handleExport}
            disabled={!exportReady || isExporting}
          >
            {isExporting ? 'Exporting…' : `Export ${selectedOption.label}`}
          </button>
        </div>
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Backup &amp; restore</h2>
            <p>
              Save or load the full CV project — content, formatting settings, template, and any
              custom fonts used by this CV.
            </p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="export-meta">
            <span className="export-meta-label">Project file</span>
            <code className="export-file-name">{projectFileName}</code>
          </div>

          <p className="export-hint">
            Project files use the {CV_PROJECT_FILE_EXTENSION} format and can be moved between
            devices or shared as a complete backup.
          </p>

          {projectError && <p className="export-error">{projectError}</p>}

          <div className="project-backup-actions">
            <button
              type="button"
              className="export-btn"
              onClick={handleExportProject}
              disabled={isExportingProject}
            >
              {isExportingProject ? 'Exporting…' : 'Export project file'}
            </button>
            <button
              type="button"
              className="export-btn export-btn--secondary"
              onClick={() => handleImport('new')}
              disabled={isImporting}
            >
              {isImporting ? 'Importing…' : 'Import as new CV'}
            </button>
            <button
              type="button"
              className="export-btn export-btn--secondary"
              onClick={() => handleImport('replace')}
              disabled={isImporting}
            >
              Replace this CV
            </button>
          </div>
        </div>
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Template style</h2>
            <p>Used in the exported file name. More visual templates can be added later.</p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="template-picker">
            {(['modern', 'classic'] as CvTemplate[]).map((template) => (
              <button
                key={template}
                type="button"
                className={selectedTemplate === template ? 'active' : ''}
                onClick={() => onTemplateChange(template)}
              >
                {template}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
