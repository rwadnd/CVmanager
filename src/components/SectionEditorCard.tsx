import { useState, type DragEvent } from 'react'
import type { CvSection, SubSectionType } from '../types/cv'
import { SUB_SECTION_LABELS } from '../types/cv'
import { suggestSavedSubSectionName } from '../lib/savedContent'
import { DragHandle } from './DragHandle'
import { AddContentBlockMenu } from './AddContentBlockMenu'
import { RichTextField } from './RichTextField'
import { SaveNameDialog } from './SaveNameDialog'
import { SubSectionEditor } from './SubSectionEditor'
import './SectionEditorCard.css'

interface SectionEditorCardProps {
  section: CvSection
  index: number
  isExpanded: boolean
  isDragging: boolean
  isDropTarget: boolean
  onToggleExpanded: () => void
  isSubSectionExpanded: (subSectionId: string) => boolean
  onToggleSubSection: (subSectionId: string) => void
  onSectionChange: (section: CvSection) => void
  onRemove: () => void
  onSaveTemplate: () => void
  onAddSubSection: (type: SubSectionType) => void
  onSaveSubSectionTemplate: (subSectionId: string, name: string) => void
  onDragStart: (index: number) => void
  onDragOver: (index: number) => void
  onDrop: (index: number) => void
  onDragEnd: () => void
  onReorderSubSections: (fromIndex: number, toIndex: number) => void
}

export function SectionEditorCard({
  section,
  index,
  isExpanded,
  isDragging,
  isDropTarget,
  onToggleExpanded,
  isSubSectionExpanded,
  onToggleSubSection,
  onSectionChange,
  onRemove,
  onSaveTemplate,
  onAddSubSection,
  onSaveSubSectionTemplate,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onReorderSubSections,
}: SectionEditorCardProps) {
  const [dragSubIndex, setDragSubIndex] = useState<number | null>(null)
  const [dropSubIndex, setDropSubIndex] = useState<number | null>(null)
  const [saveTarget, setSaveTarget] = useState<{ subSectionId: string; defaultName: string } | null>(
    null,
  )

  const blockCount = section.subSections.length
  const summary =
    blockCount === 0
      ? 'No content blocks'
      : `${blockCount} block${blockCount === 1 ? '' : 's'}`

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    onDragOver(index)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    onDrop(index)
  }

  const handleSubDragStart = (subIndex: number, event: DragEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    setDragSubIndex(subIndex)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(subIndex))
  }

  const handleSubDrop = (subIndex: number, event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (dragSubIndex !== null && dragSubIndex !== subIndex) {
      onReorderSubSections(dragSubIndex, subIndex)
    }
    setDragSubIndex(null)
    setDropSubIndex(null)
  }

  return (
    <section
      className={`interactive-section ${isExpanded ? 'is-expanded' : ''} ${isDragging ? 'is-dragging' : ''} ${isDropTarget ? 'is-drop-target' : ''} ${!section.enabled ? 'is-disabled' : ''}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="section-card-toolbar">
        <DragHandle
          label={`Drag section ${section.header || 'section'}`}
          onDragStart={(event) => {
            onDragStart(index)
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', String(index))
          }}
          onDragEnd={onDragEnd}
        />

        <button
          type="button"
          className="collapse-btn"
          onClick={onToggleExpanded}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse section' : 'Expand section'}
        >
          <span className={`chevron ${isExpanded ? 'expanded' : ''}`} aria-hidden="true">
            ›
          </span>
        </button>

        <div className="section-card-summary">
          <RichTextField
            compact
            className="section-title-rich-text"
            inputClassName="section-title-input"
            value={section.header}
            placeholder="Section title"
            onChange={(header) => onSectionChange({ ...section, header })}
          />
          {!isExpanded && <span className="section-meta">{summary}</span>}
        </div>

        <label className="section-toggle" title="Include in CV">
          <input
            type="checkbox"
            checked={section.enabled}
            onChange={() => onSectionChange({ ...section, enabled: !section.enabled })}
          />
          <span>Include</span>
        </label>
      </div>

      {isExpanded && (
        <div className="section-card-body">
          <div className="section-card-actions-row">
            <button type="button" className="ghost-btn" onClick={onSaveTemplate}>
              Save to library
            </button>
            <button type="button" className="ghost-btn danger" onClick={onRemove}>
              Delete section
            </button>
          </div>

          <div className="subsection-list">
            {section.subSections.length === 0 && (
              <p className="subsection-empty">No blocks yet. Add one below.</p>
            )}

            {section.subSections.map((subSection, subIndex) => (
              <div
                key={subSection.id}
                className={`subsection-row ${dragSubIndex === subIndex ? 'is-dragging' : ''} ${dropSubIndex === subIndex ? 'is-drop-target' : ''}`}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDropSubIndex(subIndex)
                }}
                onDrop={(event) => handleSubDrop(subIndex, event)}
                onDragLeave={() => setDropSubIndex(null)}
              >
                <SubSectionEditor
                  subSection={subSection}
                  isExpanded={isSubSectionExpanded(subSection.id)}
                  onToggleExpanded={() => onToggleSubSection(subSection.id)}
                  dragHandle={
                    <DragHandle
                      label={`Drag block ${SUB_SECTION_LABELS[subSection.type]}`}
                      onDragStart={(event) => handleSubDragStart(subIndex, event)}
                      onDragEnd={() => {
                        setDragSubIndex(null)
                        setDropSubIndex(null)
                      }}
                    />
                  }
                  onChange={(updated) =>
                    onSectionChange({
                      ...section,
                      subSections: section.subSections.map((item) =>
                        item.id === updated.id ? updated : item,
                      ),
                    })
                  }
                  onRemove={() =>
                    onSectionChange({
                      ...section,
                      subSections: section.subSections.filter((item) => item.id !== subSection.id),
                    })
                  }
                  onSave={() => {
                    setSaveTarget({
                      subSectionId: subSection.id,
                      defaultName: suggestSavedSubSectionName(section.header, subSection),
                    })
                  }}
                />
              </div>
            ))}
          </div>

          <AddContentBlockMenu onSelect={onAddSubSection} />
        </div>
      )}

      {saveTarget && (
        <SaveNameDialog
          title="Save to library"
          description="Choose a name for this block in your saved library."
          defaultName={saveTarget.defaultName}
          onConfirm={(name) => {
            onSaveSubSectionTemplate(saveTarget.subSectionId, name)
            setSaveTarget(null)
          }}
          onCancel={() => setSaveTarget(null)}
        />
      )}
    </section>
  )
}
