import { useState } from 'react'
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
  onSaveSubSectionTemplate: (sectionId: string, subSectionId: string, name: string) => void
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
}: SectionsTabProps) {
  const [dragSectionIndex, setDragSectionIndex] = useState<number | null>(null)
  const [dropSectionIndex, setDropSectionIndex] = useState<number | null>(null)

  const finishSectionDrag = (targetIndex?: number) => {
    const toIndex = targetIndex ?? dropSectionIndex
    if (
      dragSectionIndex !== null &&
      toIndex !== null &&
      dragSectionIndex !== toIndex
    ) {
      onReorderSections(dragSectionIndex, toIndex)
    }
    setDragSectionIndex(null)
    setDropSectionIndex(null)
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

      <div className="section-list">
        {cv.sections.map((section, index) => (
          <SectionEditorCard
            key={section.id}
            section={section}
            index={index}
            isExpanded={isExpanded(expansion.sections, section.id)}
            isDragging={dragSectionIndex === index}
            isDropTarget={dropSectionIndex === index && dragSectionIndex !== index}
            onToggleExpanded={() => onToggleSection(section.id)}
            isSubSectionExpanded={(subSectionId) => isExpanded(expansion.subSections, subSectionId)}
            onToggleSubSection={onToggleSubSection}
            onSectionChange={(updated) => onSectionChange(section.id, updated)}
            onRemove={() => onRemoveSection(section.id)}
            onSaveTemplate={() => onSaveSectionTemplate(section.id)}
            onAddSubSection={(type) => onAddSubSection(section.id, type)}
            onSaveSubSectionTemplate={(subSectionId, name) =>
              onSaveSubSectionTemplate(section.id, subSectionId, name)
            }
            onDragStart={setDragSectionIndex}
            onDragOver={setDropSectionIndex}
            onDrop={finishSectionDrag}
            onDragEnd={finishSectionDrag}
            onReorderSubSections={(fromIndex, toIndex) =>
              onReorderSubSections(section.id, fromIndex, toIndex)
            }
          />
        ))}
      </div>

      <button type="button" className="add-section-btn" onClick={onAddSection}>
        + Add section
      </button>
    </>
  )
}
