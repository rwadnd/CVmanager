import { useState, type DragEvent } from 'react'
import type { CvDocument, CvHeader, CvSection, SubSectionType } from '../types/cv'
import { isExpanded } from '../lib/editorExpansion'
import type { EditorExpansionState } from '../lib/editorExpansion'
import { HeaderContactEditor } from './HeaderContactEditor'
import { RichTextField } from './RichTextField'
import { SectionEditorCard } from './SectionEditorCard'
import './SectionEditorCard.css'

interface SectionsTabProps {
  cv: CvDocument
  expansion: EditorExpansionState
  onToggleHeader: () => void
  onToggleSection: (sectionId: string) => void
  onToggleSubSection: (subSectionId: string) => void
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
  savedSubSectionGroups: string[]
}

export function SectionsTab({
  cv,
  expansion,
  onToggleHeader,
  onToggleSection,
  onToggleSubSection,
  onHeaderChange,
  onSectionChange,
  onReorderSections,
  onReorderSubSections,
  onAddSection,
  onRemoveSection,
  onAddSubSection,
  onSaveSectionTemplate,
  onSaveSubSectionTemplate,
  savedSubSectionGroups,
}: SectionsTabProps) {
  const [dragSectionIndex, setDragSectionIndex] = useState<number | null>(null)
  const [sectionDragTarget, setSectionDragTarget] = useState<number | null>(null)

  const finishSectionDrag = (targetSlot?: number, fromIndexOverride?: number | null) => {
    const slot = targetSlot ?? sectionDragTarget
    const fromIndex = fromIndexOverride ?? dragSectionIndex
    if (fromIndex !== null && slot !== null) {
      const toIndex = slot > fromIndex ? slot - 1 : slot
      if (toIndex !== fromIndex) {
        onReorderSections(fromIndex, toIndex)
      }
    }
    setDragSectionIndex(null)
    setSectionDragTarget(null)
  }

  const extractDraggedSectionIndex = (event: DragEvent<HTMLElement>): number | null => {
    const custom = event.dataTransfer.getData('application/x-cvmanager-section-index')
    const parsedCustom = Number.parseInt(custom, 10)
    if (!Number.isNaN(parsedCustom)) {
      return parsedCustom
    }
    const plain = event.dataTransfer.getData('text/plain')
    const parsedPlain = Number.parseInt(plain, 10)
    if (!Number.isNaN(parsedPlain)) {
      return parsedPlain
    }
    return dragSectionIndex
  }

  const onSectionRowDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    if (dragSectionIndex === null) {
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    const isBefore = event.clientY < rect.top + rect.height / 2
    setSectionDragTarget(isBefore ? index : index + 1)
  }

  const onSectionListDrop = (event: DragEvent<HTMLDivElement>) => {
    if (dragSectionIndex === null) {
      return
    }
    event.preventDefault()
    const fromIndex = extractDraggedSectionIndex(event)
    const targetSlot = sectionDragTarget ?? cv.sections.length
    finishSectionDrag(targetSlot, fromIndex)
  }

  const updateContactItems = (contactItems: CvHeader['contactItems']) => {
    onHeaderChange({ ...cv.header, contactItems })
  }

  return (
    <>
      <section className={`section-card collapsible-card ${expansion.header ? 'is-expanded' : ''}`}>
        <div className="collapsible-card-toolbar">
          <button
            type="button"
            className="collapse-btn"
            onClick={onToggleHeader}
            aria-expanded={expansion.header}
            aria-label={expansion.header ? 'Collapse header' : 'Expand header'}
          >
            <span className={`chevron ${expansion.header ? 'expanded' : ''}`} aria-hidden="true">
              ›
            </span>
          </button>
          <span className="collapsible-card-title">Header</span>
        </div>
        {expansion.header && (
          <div className="collapsible-card-body">
            <p className="section-help">Name, title, and contact line at the top of the CV.</p>
            <label className="field">
              <span>Full name</span>
              <input
                type="text"
                value={cv.header.fullName}
                onChange={(event) =>
                  onHeaderChange({ ...cv.header, fullName: event.target.value })
                }
              />
            </label>
            <RichTextField
              label="Title"
              value={cv.header.title}
              onChange={(title) => onHeaderChange({ ...cv.header, title })}
            />
            <HeaderContactEditor
              items={cv.header.contactItems}
              onChange={updateContactItems}
            />
          </div>
        )}
      </section>

      <p className="sections-hint">Drag ⋮⋮ to reorder. Click › to expand or collapse.</p>

      <div
        className="section-list"
        onDragOver={(event) => {
          if (dragSectionIndex === null) {
            return
          }
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          if (cv.sections.length === 0) {
            setSectionDragTarget(0)
          }
        }}
        onDrop={onSectionListDrop}
      >
        <div className={`section-insert-line ${sectionDragTarget === 0 ? 'is-active' : ''}`} />
        {cv.sections.map((section, index) => (
          <div key={section.id}>
            <div className={`section-insert-line ${sectionDragTarget === index ? 'is-active' : ''}`} />
            <div onDragOver={(event) => onSectionRowDragOver(event, index)}>
              <SectionEditorCard
                section={section}
                index={index}
                isExpanded={isExpanded(expansion.sections, section.id)}
                isDragging={dragSectionIndex === index}
                isDropTarget={false}
                onToggleExpanded={() => onToggleSection(section.id)}
                isSubSectionExpanded={(subSectionId) =>
                  isExpanded(expansion.subSections, subSectionId)
                }
                onToggleSubSection={onToggleSubSection}
                onSectionChange={(updated) => onSectionChange(section.id, updated)}
                onRemove={() => onRemoveSection(section.id)}
                onSaveTemplate={() => onSaveSectionTemplate(section.id)}
                onAddSubSection={(type) => onAddSubSection(section.id, type)}
                onSaveSubSectionTemplate={(subSectionId, name, group) =>
                  onSaveSubSectionTemplate(section.id, subSectionId, name, group)
                }
                savedSubSectionGroups={savedSubSectionGroups}
                onDragStart={setDragSectionIndex}
                onDragEnd={() => finishSectionDrag()}
                onReorderSubSections={(fromIndex, toIndex) =>
                  onReorderSubSections(section.id, fromIndex, toIndex)
                }
              />
            </div>
            <div
              className={`section-insert-line ${sectionDragTarget === index + 1 ? 'is-active' : ''}`}
            />
          </div>
        ))}
      </div>

      <button type="button" className="add-section-btn" onClick={onAddSection}>
        + Add section
      </button>
    </>
  )
}
