import type { DragEvent } from 'react'
import './DragHandle.css'

interface DragHandleProps {
  label?: string
  onDragStart: (event: DragEvent<HTMLButtonElement>) => void
  onDragEnd: () => void
}

export function DragHandle({ label = 'Drag to reorder', onDragStart, onDragEnd }: DragHandleProps) {
  return (
    <button
      type="button"
      className="drag-handle"
      draggable
      aria-label={label}
      title={label}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <span aria-hidden="true">⋮⋮</span>
    </button>
  )
}
