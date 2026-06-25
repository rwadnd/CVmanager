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
  group: string
  subSection: SubSection
}

interface SavedContentTabProps {
  currentSections: CvSection[]
  savedSections: SavedSectionTemplate[]
  savedSubSections: SavedSubSectionTemplate[]
  savedSubSectionGroups: string[]
  expansion: EditorExpansionState
  onToggleSavedSubSection: (savedId: string) => void
  onInsertSection: (savedId: string) => void
  onInsertSubSection: (savedId: string, sectionId: string) => void
  onUpdateSavedSubSection: (
    savedId: string,
    updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'group' | 'subSection'>>,
  ) => void
  onMoveSavedSubSection: (
    savedId: string,
    targetGroup: string,
    targetIndexInGroup?: number,
  ) => void
  onDeleteSavedSection: (savedId: string) => void
  onDeleteSavedSubSection: (savedId: string) => void
  onCreateSavedGroup: (name: string) => void
  onDeleteSavedGroup: (name: string) => void
}

export function SavedContentTab({
  currentSections,
  savedSections,
  savedSubSections,
  savedSubSectionGroups,
  expansion,
  onToggleSavedSubSection,
  onInsertSection,
  onInsertSubSection,
  onUpdateSavedSubSection,
  onMoveSavedSubSection,
  onDeleteSavedSection,
  onDeleteSavedSubSection,
  onCreateSavedGroup,
  onDeleteSavedGroup,
}: SavedContentTabProps) {
  const defaultTargetSectionId = currentSections[0]?.id ?? ''
  const [dragSubId, setDragSubId] = useState<string | null>(null)
  const [dragTarget, setDragTarget] = useState<{ group: string; index: number } | null>(null)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [newGroupName, setNewGroupName] = useState('')

  const groups = groupSavedSubSections(savedSubSections, savedSubSectionGroups)
  const allGroupNames = groups.map((group) => group.name)

  const finishSubDrag = (
    targetGroup: string,
    targetIndexInGroup?: number,
    fromIdOverride?: string | null,
  ) => {
    const toIndex =
      targetIndexInGroup ??
      (dragTarget?.group === targetGroup ? dragTarget.index : undefined)
    const fromId = fromIdOverride ?? dragSubId
    if (fromId) {
      onMoveSavedSubSection(fromId, targetGroup, toIndex)
    }
    setDragSubId(null)
    setDragTarget(null)
  }

  const getDraggedSavedId = (event: DragEvent<HTMLElement>): string | null => {
    return (
      event.dataTransfer.getData('application/x-cvmanager-saved-subsection-id') ||
      event.dataTransfer.getData('text/plain') ||
      dragSubId
    )
  }

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((current) => ({
      ...current,
      [groupName]: !(current[groupName] ?? false),
    }))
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
          <div className="saved-group-create">
            <input
              type="text"
              value={newGroupName}
              placeholder="New group"
              onChange={(event) => setNewGroupName(event.target.value)}
            />
            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                const normalized = newGroupName.trim()
                if (!normalized) {
                  return
                }
                onCreateSavedGroup(normalized)
                setNewGroupName('')
              }}
              disabled={!newGroupName.trim()}
            >
              +
            </button>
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

          <div className="saved-subsection-groups">
            {groups.map((group) => {
              const isCollapsed = collapsedGroups[group.name] ?? false
              return (
                <section key={group.name} className="saved-group">
                  <div className="saved-group-header">
                    <button
                      type="button"
                      className="saved-group-toggle"
                      onClick={() => toggleGroup(group.name)}
                      aria-expanded={!isCollapsed}
                      onDragOver={(event) => {
                        event.preventDefault()
                        event.dataTransfer.dropEffect = 'move'
                        setDragTarget({ group: group.name, index: group.items.length })
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        const fromId = getDraggedSavedId(event)
                        finishSubDrag(group.name, group.items.length, fromId)
                      }}
                    >
                      <span className={`chevron ${isCollapsed ? '' : 'expanded'}`} aria-hidden>
                        ›
                      </span>
                      <strong>{group.name}</strong>
                      <span>{group.items.length}</span>
                    </button>
                    {group.name !== 'General' && (
                      <button
                        type="button"
                        className="ghost-btn danger"
                        onClick={() => onDeleteSavedGroup(group.name)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  {!isCollapsed && (
                    <div
                      className="subsection-list"
                      onDragOver={(event) => {
                        event.preventDefault()
                        event.dataTransfer.dropEffect = 'move'
                        if (group.items.length === 0) {
                          setDragTarget({ group: group.name, index: 0 })
                        }
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        const fromId = getDraggedSavedId(event)
                        const fallbackIndex = group.items.length
                        const targetIndex =
                          dragTarget?.group === group.name ? dragTarget.index : fallbackIndex
                        finishSubDrag(group.name, targetIndex, fromId)
                      }}
                    >
                      <div
                        className={`saved-insert-line ${dragTarget?.group === group.name && dragTarget.index === 0 ? 'is-active' : ''}`}
                      />
                      {group.items.map((template, index) => (
                        <div key={template.id}>
                          <div
                            className={`subsection-row ${dragSubId === template.id ? 'is-dragging' : ''}`}
                            onDragOver={(event: DragEvent<HTMLDivElement>) => {
                              event.preventDefault()
                              event.dataTransfer.dropEffect = 'move'
                              const rect = event.currentTarget.getBoundingClientRect()
                              const isBefore = event.clientY < rect.top + rect.height / 2
                              setDragTarget({
                                group: group.name,
                                index: isBefore ? index : index + 1,
                              })
                            }}
                          >
                          <SavedSubSectionEditor
                            template={template}
                            allGroupNames={allGroupNames}
                            isExpanded={isExpanded(expansion.savedSubSections, template.id)}
                            onToggleExpanded={() => onToggleSavedSubSection(template.id)}
                            availableSections={currentSections}
                            defaultTargetSectionId={defaultTargetSectionId}
                            onUpdate={(updates) => onUpdateSavedSubSection(template.id, updates)}
                            onInsert={(sectionId) => onInsertSubSection(template.id, sectionId)}
                            onDelete={() => onDeleteSavedSubSection(template.id)}
                            onDragStart={(event) => {
                              setDragSubId(template.id)
                              event.dataTransfer.effectAllowed = 'move'
                              event.dataTransfer.setData(
                                'application/x-cvmanager-saved-subsection-id',
                                template.id,
                              )
                              event.dataTransfer.setData('text/plain', template.id)
                            }}
                            onDragEnd={() => {
                              setDragSubId(null)
                              setDragTarget(null)
                            }}
                          />
                        </div>
                          <div
                            className={`saved-insert-line ${dragTarget?.group === group.name && dragTarget.index === index + 1 ? 'is-active' : ''}`}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}

interface SavedSubSectionEditorProps {
  template: SavedSubSectionTemplate
  allGroupNames: string[]
  isExpanded: boolean
  onToggleExpanded: () => void
  availableSections: CvSection[]
  defaultTargetSectionId: string
  onUpdate: (updates: Partial<Pick<SavedSubSectionTemplate, 'name' | 'group' | 'subSection'>>) => void
  onInsert: (sectionId: string) => void
  onDelete: () => void
  onDragStart: (event: DragEvent<HTMLButtonElement>) => void
  onDragEnd: () => void
}

function SavedSubSectionEditor({
  template,
  allGroupNames,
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
  const [customGroupName, setCustomGroupName] = useState('')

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
          <span className="sub-editor-footer-label">Folder</span>
          <div className="sub-editor-footer-actions">
            <select
              aria-label="Saved folder"
              value={template.group}
              onChange={(event) => onUpdate({ group: event.target.value })}
            >
              {allGroupNames.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="New folder name"
              value={customGroupName}
              onChange={(event) => setCustomGroupName(event.target.value)}
            />
            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                const normalized = customGroupName.trim()
                if (!normalized) {
                  return
                }
                onUpdate({ group: normalized })
                setCustomGroupName('')
              }}
              disabled={!customGroupName.trim()}
            >
              Move
            </button>
          </div>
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

function normalizeSavedGroupName(name: string | undefined): string {
  const trimmed = name?.trim()
  return trimmed || 'General'
}

function groupSavedSubSections(
  savedSubSections: SavedSubSectionTemplate[],
  savedSubSectionGroups: string[],
): {
  name: string
  items: SavedSubSectionTemplate[]
}[] {
  const map = new Map<string, SavedSubSectionTemplate[]>()
  for (const group of savedSubSectionGroups) {
    const normalizedGroup = normalizeSavedGroupName(group)
    if (!map.has(normalizedGroup)) {
      map.set(normalizedGroup, [])
    }
  }
  for (const template of savedSubSections) {
    const groupName = normalizeSavedGroupName(template.group)
    const existing = map.get(groupName)
    const normalizedTemplate =
      groupName === template.group ? template : { ...template, group: groupName }
    if (existing) {
      existing.push(normalizedTemplate)
    } else {
      map.set(groupName, [normalizedTemplate])
    }
  }

  return [...map.entries()].map(([name, items]) => ({ name, items }))
}
