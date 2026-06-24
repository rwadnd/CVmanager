import { useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { type InlineFormat, toggleInlineFormat } from '../lib/inlineTextFormat'
import './RichTextField.css'

interface RichTextFieldProps {
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  rows?: number
  placeholder?: string
  label?: ReactNode
  className?: string
  inputClassName?: string
  compact?: boolean
}

export function RichTextField({
  value,
  onChange,
  multiline = false,
  rows = 4,
  placeholder,
  label,
  className,
  inputClassName,
  compact = false,
}: RichTextFieldProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null)

  const applyFormat = (format: InlineFormat) => {
    const input = inputRef.current
    if (!input) {
      return
    }

    const start = input.selectionStart ?? value.length
    const end = input.selectionEnd ?? value.length
    const next = toggleInlineFormat(value, start, end, format)
    onChange(next.value)

    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(next.selectionStart, next.selectionEnd)
    })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey)) {
      return
    }

    const key = event.key.toLowerCase()
    const formatByKey: Record<string, InlineFormat | undefined> = {
      b: 'bold',
      i: 'italic',
      u: 'underline',
    }
    const format = formatByKey[key]
    if (!format) {
      return
    }

    event.preventDefault()
    applyFormat(format)
  }

  const fieldClassName = ['rich-text-input', inputClassName].filter(Boolean).join(' ')

  return (
    <div className={['rich-text-field', compact && 'rich-text-field--compact', className].filter(Boolean).join(' ')}>
      {label && <div className="rich-text-label">{label}</div>}
      {multiline ? (
        <textarea
          ref={inputRef as RefObject<HTMLTextAreaElement>}
          className={fieldClassName}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <input
          ref={inputRef as RefObject<HTMLInputElement>}
          type="text"
          className={fieldClassName}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      )}
    </div>
  )
}
