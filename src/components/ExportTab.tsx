import { useState } from 'react'
import type { CvDocument, CvTemplate } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings } from '../types/settings'
import {
  EXPORT_FORMATS,
  canExportCv,
  exportCv,
  getCvExportBaseName,
  type ExportFormatId,
} from '../lib/cvExport'
import './ExportTab.css'

interface ExportTabProps {
  cv: CvDocument
  settings: CvSettings
  customFonts: CustomFont[]
  selectedTemplate: CvTemplate
  onTemplateChange: (template: CvTemplate) => void
}

export function ExportTab({
  cv,
  settings,
  customFonts,
  selectedTemplate,
  onTemplateChange,
}: ExportTabProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormatId>('docx')
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exportReady = canExportCv(cv)
  const selectedOption = EXPORT_FORMATS.find((format) => format.id === selectedFormat) ?? EXPORT_FORMATS[0]
  const fileName = `${getCvExportBaseName(cv, selectedTemplate)}${selectedOption.extension}`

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

  return (
    <>
      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Export CV</h2>
            <p>Download your CV in the format that fits how you want to share it.</p>
          </div>
        </div>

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
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Template style</h2>
            <p>Used in the exported file name. More visual templates can be added later.</p>
          </div>
        </div>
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
      </section>
    </>
  )
}
