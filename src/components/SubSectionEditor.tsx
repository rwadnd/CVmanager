import { type ReactNode } from 'react'
import type { SubSection } from '../types/cv'
import { SUB_SECTION_LABELS } from '../types/cv'
import { stripInlineMarkup } from '../lib/inlineTextFormat'
import { RichTextField } from './RichTextField'
import './SubSectionEditor.css'

interface SubSectionEditorProps {
  subSection: SubSection
  isExpanded: boolean
  onToggleExpanded: () => void
  dragHandle?: ReactNode
  onChange: (subSection: SubSection) => void
  onRemove: () => void
  onSave?: () => void
  templateName?: string
  onTemplateNameChange?: (name: string) => void
  removeLabel?: string
  footer?: ReactNode
}

export function SubSectionEditor({
  subSection,
  isExpanded,
  onToggleExpanded,
  dragHandle,
  onChange,
  onRemove,
  onSave,
  templateName,
  onTemplateNameChange,
  removeLabel = 'Remove',
  footer,
}: SubSectionEditorProps) {
  const preview = buildPreview(subSection)

  return (
    <div className="sub-editor">
      <div className="sub-editor-toolbar">
        {dragHandle}
        <button
          type="button"
          className="collapse-btn"
          onClick={onToggleExpanded}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse block' : 'Expand block'}
        >
          <span className={`chevron ${isExpanded ? 'expanded' : ''}`} aria-hidden="true">
            ›
          </span>
        </button>
        <div className="sub-editor-summary">
          <span className="sub-editor-type">
            {templateName?.trim() || SUB_SECTION_LABELS[subSection.type]}
          </span>
          {!isExpanded && preview && <span className="sub-editor-preview">{preview}</span>}
        </div>
        <div className="sub-editor-actions">
          {onSave && (
            <button type="button" className="ghost-btn" onClick={onSave}>
              Save
            </button>
          )}
          <button type="button" className="ghost-btn danger" onClick={onRemove}>
            {removeLabel}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="sub-editor-body">
          {onTemplateNameChange && (
            <label className="field">
              <span>Library name</span>
              <input
                type="text"
                value={templateName ?? ''}
                onChange={(event) => onTemplateNameChange(event.target.value)}
                placeholder="Name in saved library"
              />
            </label>
          )}
          {subSection.type === 'paragraph' && (
            <RichTextField
              label="Text"
              multiline
              rows={4}
              value={subSection.text}
              onChange={(text) => onChange({ ...subSection, text })}
            />
          )}

          {subSection.type === 'header' && (
            <>
              <RichTextField
                label="Header text"
                value={subSection.text}
                onChange={(text) => onChange({ ...subSection, text })}
              />
              <RichTextField
                label="Date (right-aligned in preview)"
                value={subSection.date}
                onChange={(date) => onChange({ ...subSection, date })}
              />
            </>
          )}

          {subSection.type === 'line' && (
            <RichTextField
              label="Line text"
              value={subSection.text}
              onChange={(text) => onChange({ ...subSection, text })}
            />
          )}

          {subSection.type === 'separator' && (
            <p className="sub-editor-hint">Inserts a horizontal separator in the CV.</p>
          )}

          {subSection.type === 'bullets' && (
            <ListEditor
              label="Bullet points"
              items={subSection.items}
              onChange={(items) => onChange({ ...subSection, items })}
            />
          )}

          {subSection.type === 'numbered' && (
            <ListEditor
              label="Numbered items"
              items={subSection.items}
              onChange={(items) => onChange({ ...subSection, items })}
            />
          )}

          {subSection.type === 'entry' && (
            <>
              <RichTextField
                label="Title"
                value={subSection.title}
                onChange={(title) => onChange({ ...subSection, title })}
              />
              <RichTextField
                label="Date (right-aligned in preview)"
                value={subSection.date}
                onChange={(date) => onChange({ ...subSection, date })}
              />
              <RichTextField
                label="Context line"
                value={subSection.context}
                onChange={(context) => onChange({ ...subSection, context })}
              />
              <ListEditor
                label="Bullet points"
                items={subSection.bullets}
                onChange={(bullets) => onChange({ ...subSection, bullets })}
              />
            </>
          )}
          {footer && <div className="sub-editor-footer">{footer}</div>}
        </div>
      )}
    </div>
  )
}

interface ListEditorProps {
  label: string
  items: string[]
  onChange: (items: string[]) => void
}

function ListEditor({ label, items, onChange }: ListEditorProps) {
  const updateItem = (index: number, value: string) => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? value : item)))
  }

  const addItem = () => onChange([...items, ''])

  const removeItem = (index: number) => {
    if (items.length === 1) {
      onChange([''])
      return
    }
    onChange(items.filter((_, itemIndex) => itemIndex !== index))
  }

  return (
    <div className="list-editor">
      <span className="field-label">{label}</span>
      {items.map((item, index) => (
        <div key={index} className="list-row">
          <RichTextField
            multiline
            rows={2}
            value={item}
            placeholder={`Item ${index + 1}`}
            onChange={(value) => updateItem(index, value)}
          />
          <button type="button" className="ghost-btn" onClick={() => removeItem(index)}>
            ×
          </button>
        </div>
      ))}
      <button type="button" className="ghost-btn" onClick={addItem}>
        + Add item
      </button>
    </div>
  )
}

function buildPreview(subSection: SubSection): string {
  switch (subSection.type) {
    case 'paragraph':
      return stripInlineMarkup(subSection.text).trim().slice(0, 72) || 'Empty paragraph'
    case 'header': {
      const preview = [stripInlineMarkup(subSection.text), stripInlineMarkup(subSection.date)]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' · ')
      return preview || 'Empty header'
    }
    case 'line':
      return stripInlineMarkup(subSection.text).trim() || 'Empty line'
    case 'separator':
      return 'Separator'
    case 'bullets':
    case 'numbered': {
      const count = subSection.items.filter((item) => item.trim()).length
      return count === 0 ? 'No items' : `${count} item${count === 1 ? '' : 's'}`
    }
    case 'entry':
      return (
        stripInlineMarkup(subSection.title).trim() ||
        stripInlineMarkup(subSection.context).trim() ||
        'Empty entry'
      )
  }
}
