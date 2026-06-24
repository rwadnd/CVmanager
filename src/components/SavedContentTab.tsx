import { useState, type DragEvent } from 'react'
import type { CvSection, SubSection } from '../types/cv'
import { formatSavedSubSectionLabel } from '../lib/savedContent'
import { isExpanded } from '../lib/editorExpansion'
import type { EditorExpansionState } from '../lib/editorExpansion'
import { DragHandle } from './DragHandle'
import { SubSectionEditor } from './SubSectionEditor'

export interface SavedSectionTemplate {
  id: string
  name: string
  section: CvSection
}

export interface SavedSubSectionTemplate {
  id: string
  name: string
  subSection: SubSection
}

interface SavedContentTabProps {
  currentSections: CvSection[]
  savedSections: SavedSectionTemplate[]
  savedSubSections: SavedSubSectionTemplate[]
  expansion: EditorExpansionState
  onToggleSavedSubSection: (savedId: string) => void
  onInsertSection: (savedId: string) => void
  onInsertSubSection: (savedId: string, sectionId: string) => void
  onUpdateSavedSubSection: (
    savedId: string,
    updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'subSection'>>,
  ) => void
  onReorderSavedSubSections: (fromIndex: number, toIndex: number) => void
  onDeleteSavedSection: (savedId: string) => void
  onDeleteSavedSubSection: (savedId: string) => void
}

export function SavedContentTab({
  currentSections,
  savedSections,
  savedSubSections,
  expansion,
  onToggleSavedSubSection,
  onInsertSection,
  onInsertSubSection,
  onUpdateSavedSubSection,
  onReorderSavedSubSections,
  onDeleteSavedSection,
  onDeleteSavedSubSection,
}: SavedContentTabProps) {
  const defaultTargetSectionId = currentSections[0]?.id ?? ''
  const [dragSubIndex, setDragSubIndex] = useState<number | null>(null)
  const [dropSubIndex, setDropSubIndex] = useState<number | null>(null)

  const finishSubDrag = (targetIndex?: number) => {
    const toIndex = targetIndex ?? dropSubIndex
    if (dragSubIndex !== null && toIndex !== null && dragSubIndex !== toIndex) {
      onReorderSavedSubSections(dragSubIndex, toIndex)
    }
    setDragSubIndex(null)
    setDropSubIndex(null)
  }

  return (
    <>
      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Saved sections</h2>
            <p>Reusable full sections like Projects, Skills, or Awards.</p>
          </div>
        </div>
        <div className="section-card-body">
          {savedSections.length === 0 && (
            <p className="saved-empty-state">No saved sections yet. Save one from the Sections tab.</p>
          )}
          {savedSections.map((template) => (
            <div key={template.id} className="saved-item">
              <div>
                <strong>{template.name}</strong>
                <p>{template.section.subSections.length} content block(s)</p>
              </div>
              <div className="saved-item-actions">
                <button type="button" className="ghost-btn" onClick={() => onInsertSection(template.id)}>
                  Add to CV
                </button>
                <button
                  type="button"
                  className="ghost-btn danger"
                  onClick={() => onDeleteSavedSection(template.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Saved sub-sections</h2>
            <p>Edit, reorder, and insert reusable blocks into any section.</p>
          </div>
        </div>
        <div className="section-card-body">
          {savedSubSections.length === 0 && (
            <p className="saved-empty-state">
              No saved sub-sections yet. Save one from any block in the Sections tab.
            </p>
          )}

          {savedSubSections.length > 0 && (
            <p className="sections-hint">Drag ⋮⋮ to reorder. Click › to expand or collapse.</p>
          )}

          <div className="subsection-list">
            {savedSubSections.map((template, index) => (
              <div
                key={template.id}
                className={`subsection-row ${dragSubIndex === index ? 'is-dragging' : ''} ${dropSubIndex === index ? 'is-drop-target' : ''}`}
                onDragOver={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault()
                  setDropSubIndex(index)
                }}
                onDrop={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault()
                  finishSubDrag(index)
                }}
                onDragLeave={() => setDropSubIndex(null)}
              >
                <SavedSubSectionEditor
                  template={template}
                  isExpanded={isExpanded(expansion.savedSubSections, template.id)}
                  onToggleExpanded={() => onToggleSavedSubSection(template.id)}
                  availableSections={currentSections}
                  defaultTargetSectionId={defaultTargetSectionId}
                  onUpdate={(updates) => onUpdateSavedSubSection(template.id, updates)}
                  onInsert={(sectionId) => onInsertSubSection(template.id, sectionId)}
                  onDelete={() => onDeleteSavedSubSection(template.id)}
                  onDragStart={(event) => {
                    setDragSubIndex(index)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', String(index))
                  }}
                  onDragEnd={() => finishSubDrag()}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

interface SavedSubSectionEditorProps {
  template: SavedSubSectionTemplate
  isExpanded: boolean
  onToggleExpanded: () => void
  availableSections: CvSection[]
  defaultTargetSectionId: string
  onUpdate: (updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'subSection'>>) => void
  onInsert: (sectionId: string) => void
  onDelete: () => void
  onDragStart: (event: DragEvent<HTMLButtonElement>) => void
  onDragEnd: () => void
}

function SavedSubSectionEditor({
  template,
  isExpanded,
  onToggleExpanded,
  availableSections,
  defaultTargetSectionId,
  onUpdate,
  onInsert,
  onDelete,
  onDragStart,
  onDragEnd,
}: SavedSubSectionEditorProps) {
  const [selectedSectionId, setSelectedSectionId] = useState('')

  return (
    <SubSectionEditor
      subSection={template.subSection}
      isExpanded={isExpanded}
      onToggleExpanded={onToggleExpanded}
      templateName={template.name}
      onTemplateNameChange={(name) => onUpdate({ name })}
      dragHandle={
        <DragHandle
          label={`Drag saved block ${formatSavedSubSectionLabel(template.name, template.subSection)}`}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        />
      }
      onChange={(subSection) => onUpdate({ subSection })}
      onRemove={onDelete}
      removeLabel="Delete"
      footer={
        <>
          <span className="sub-editor-footer-label">Insert into CV section</span>
          <div className="sub-editor-footer-actions">
            <select
              aria-label="Target section"
              disabled={availableSections.length === 0}
              onChange={(event) => setSelectedSectionId(event.target.value)}
              value={selectedSectionId}
            >
              <option value="" disabled>
                {availableSections.length === 0 ? 'Add a section first' : 'Choose section...'}
              </option>
              {availableSections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.header || 'Untitled section'}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => onInsert(selectedSectionId)}
              disabled={!selectedSectionId}
            >
              Add to section
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => onInsert(defaultTargetSectionId)}
              disabled={!defaultTargetSectionId}
            >
              Quick add
            </button>
          </div>
        </>
      }
    />
  )
}
