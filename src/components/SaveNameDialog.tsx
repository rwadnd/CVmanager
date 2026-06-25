import { useEffect, useRef, useState } from 'react'
import './SaveNameDialog.css'

interface SaveNameDialogProps {
  title: string
  description?: string
  label?: string
  defaultName: string
  groupLabel?: string
  groupOptions?: string[]
  defaultGroup?: string
  confirmLabel?: string
  onConfirm: (name: string, group?: string) => void
  onCancel: () => void
}

export function SaveNameDialog({
  title,
  description,
  label = 'Library name',
  defaultName,
  groupLabel = 'Group',
  groupOptions,
  defaultGroup,
  confirmLabel = 'Save',
  onConfirm,
  onCancel,
}: SaveNameDialogProps) {
  const [name, setName] = useState(defaultName)
  const [group, setGroup] = useState(defaultGroup ?? groupOptions?.[0] ?? 'General')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const handleSubmit = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      return
    }

    const selectedGroup = group.trim() || 'General'
    onConfirm(trimmed, selectedGroup)
  }

  return (
    <div className="save-name-overlay" onClick={onCancel}>
      <div
        className="save-name-dialog"
        role="dialog"
        aria-labelledby="save-name-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="save-name-title">{title}</h3>
        {description && <p className="save-name-description">{description}</p>}
        <label className="field">
          <span>{label}</span>
          <input
            ref={inputRef}
            type="text"
            value={name}
            placeholder="Name in saved library"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleSubmit()
              }
              if (event.key === 'Escape') {
                onCancel()
              }
            }}
          />
        </label>
        {groupOptions && groupOptions.length > 0 && (
          <label className="field">
            <span>{groupLabel}</span>
            <select value={group} onChange={(event) => setGroup(event.target.value)}>
              {groupOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="save-name-actions">
          <button type="button" className="save-name-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="save-name-confirm"
            onClick={handleSubmit}
            disabled={!name.trim()}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
