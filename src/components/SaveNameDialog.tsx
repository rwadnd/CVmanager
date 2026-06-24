import { useEffect, useRef, useState } from 'react'
import './SaveNameDialog.css'

interface SaveNameDialogProps {
  title: string
  description?: string
  label?: string
  defaultName: string
  confirmLabel?: string
  onConfirm: (name: string) => void
  onCancel: () => void
}

export function SaveNameDialog({
  title,
  description,
  label = 'Library name',
  defaultName,
  confirmLabel = 'Save',
  onConfirm,
  onCancel,
}: SaveNameDialogProps) {
  const [name, setName] = useState(defaultName)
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

    onConfirm(trimmed)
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
