import { useEffect, useRef, useState } from 'react'
import { SUB_SECTION_LABELS, type SubSectionType } from '../types/cv'
import './AddContentBlockMenu.css'

interface AddContentBlockMenuProps {
  onSelect: (type: SubSectionType) => void
}

export function AddContentBlockMenu({ onSelect }: AddContentBlockMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleSelect = (type: SubSectionType) => {
    onSelect(type)
    setOpen(false)
  }

  return (
    <div className="add-content-block-menu" ref={rootRef}>
      <button
        type="button"
        className="add-content-block-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        + Add content block
      </button>
      {open && (
        <div className="add-content-block-dropdown" role="menu">
          {(Object.keys(SUB_SECTION_LABELS) as SubSectionType[]).map((type) => (
            <button
              key={type}
              type="button"
              role="menuitem"
              className="add-content-block-option"
              onClick={() => handleSelect(type)}
            >
              {SUB_SECTION_LABELS[type]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
