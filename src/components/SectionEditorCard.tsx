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
  onSaveSubSectionTemplate: (subSectionId: string, name: string, group: string) => void
  savedSubSectionGroups: string[]
  onDragStart: (index: number) => void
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
  savedSubSectionGroups,
  onDragStart,
  onDragEnd,
  onReorderSubSections,
}: SectionEditorCardProps) {
  const [dragSubIndex, setDragSubIndex] = useState<number | null>(null)
  const [subDragTarget, setSubDragTarget] = useState<number | null>(null)
  const [saveTarget, setSaveTarget] = useState<{ subSectionId: string; defaultName: string } | null>(
    null,
  )

  const blockCount = section.subSections.length
  const summary =
    blockCount === 0
      ? 'No content blocks'
      : `${blockCount} block${blockCount === 1 ? '' : 's'}`

  const handleSubDragStart = (subIndex: number, event: DragEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    setDragSubIndex(subIndex)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('application/x-cvmanager-subsection-index', String(subIndex))
    event.dataTransfer.setData('text/plain', String(subIndex))
  }

  const extractDraggedSubIndex = (event: DragEvent<HTMLElement>): number | null => {
    const raw = event.dataTransfer.getData('application/x-cvmanager-subsection-index')
    const parsedFromData = Number.parseInt(raw, 10)
    if (!Number.isNaN(parsedFromData)) {
      return parsedFromData
    }
    const plain = event.dataTransfer.getData('text/plain')
    const parsedPlain = Number.parseInt(plain, 10)
    if (!Number.isNaN(parsedPlain)) {
      return parsedPlain
    }
    return dragSubIndex
  }

  const finishSubDrag = (targetSlot?: number, fromIndexOverride?: number | null) => {
    const slot = targetSlot ?? subDragTarget
    const fromIndex = fromIndexOverride ?? dragSubIndex
    if (fromIndex !== null && slot !== null) {
      const toIndex = slot > fromIndex ? slot - 1 : slot
      if (fromIndex !== toIndex) {
        onReorderSubSections(fromIndex, toIndex)
      }
    }
    setDragSubIndex(null)
    setSubDragTarget(null)
  }

  return (
    <section
      className={`interactive-section ${isExpanded ? 'is-expanded' : ''} ${isDragging ? 'is-dragging' : ''} ${isDropTarget ? 'is-drop-target' : ''} ${!section.enabled ? 'is-disabled' : ''}`}
    >
      <div className="section-card-toolbar">
        <DragHandle
          label={`Drag section ${section.header || 'section'}`}
          onDragStart={(event) => {
            onDragStart(index)
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('application/x-cvmanager-section-index', String(index))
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

          <div
            className="subsection-list"
            onDragOver={(event) => {
              if (dragSubIndex === null) {
                return
              }
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              if (section.subSections.length === 0) {
                setSubDragTarget(0)
              }
            }}
            onDrop={(event) => {
              if (dragSubIndex === null) {
                return
              }
              event.preventDefault()
              const fromIndex = extractDraggedSubIndex(event)
              const targetSlot = subDragTarget ?? section.subSections.length
              finishSubDrag(targetSlot, fromIndex)
            }}
          >
            {section.subSections.length === 0 && (
              <p className="subsection-empty">No blocks yet. Add one below.</p>
            )}

            <div className={`section-insert-line ${subDragTarget === 0 ? 'is-active' : ''}`} />
            {section.subSections.map((subSection, subIndex) => (
              <div key={subSection.id}>
                <div
                  className={`subsection-row ${dragSubIndex === subIndex ? 'is-dragging' : ''}`}
                  onDragOver={(event) => {
                    if (dragSubIndex === null) {
                      return
                    }
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'move'
                    const rect = event.currentTarget.getBoundingClientRect()
                    const isBefore = event.clientY < rect.top + rect.height / 2
                    setSubDragTarget(isBefore ? subIndex : subIndex + 1)
                  }}
                  onDrop={(event) => {
                    if (dragSubIndex === null) {
                      return
                    }
                    event.preventDefault()
                    const fromIndex = extractDraggedSubIndex(event)
                    const targetSlot = subDragTarget ?? section.subSections.length
                    finishSubDrag(targetSlot, fromIndex)
                  }}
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
                          setSubDragTarget(null)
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
                <div
                  className={`section-insert-line ${subDragTarget === subIndex + 1 ? 'is-active' : ''}`}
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
          groupOptions={savedSubSectionGroups}
          defaultGroup={section.header.trim() || 'General'}
          onConfirm={(name, group) => {
            onSaveSubSectionTemplate(saveTarget.subSectionId, name, group || 'General')
            setSaveTarget(null)
          }}
          onCancel={() => setSaveTarget(null)}
        />
      )}
    </section>
  )
}
