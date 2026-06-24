import { useState } from 'react'
import type { ContactItem } from '../types/cv'
import { createContactItem } from '../lib/cvDefaults'
import { normalizeContactUrl } from '../lib/contactUrl'
import { RichTextField } from './RichTextField'
import './HeaderContactEditor.css'

interface HeaderContactEditorProps {
  items: ContactItem[]
  onChange: (items: ContactItem[]) => void
}

export function HeaderContactEditor({ items, onChange }: HeaderContactEditorProps) {
  const [linkItemId, setLinkItemId] = useState<string | null>(null)
  const [draftLink, setDraftLink] = useState('')

  const linkItem = items.find((item) => item.id === linkItemId) ?? null

  const updateItem = (itemId: string, patch: Partial<ContactItem>) => {
    onChange(items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)))
  }

  const removeItem = (itemId: string) => {
    onChange(items.filter((item) => item.id !== itemId))
    if (linkItemId === itemId) {
      setLinkItemId(null)
      setDraftLink('')
    }
  }

  const openLinkPopup = (item: ContactItem) => {
    setLinkItemId(item.id)
    setDraftLink(item.link)
  }

  const closeLinkPopup = () => {
    setLinkItemId(null)
    setDraftLink('')
  }

  const saveLink = () => {
    if (!linkItemId) return
    updateItem(linkItemId, { link: normalizeContactUrl(draftLink) })
    closeLinkPopup()
  }

  const clearLink = () => {
    if (!linkItemId) return
    updateItem(linkItemId, { link: '' })
    closeLinkPopup()
  }

  return (
    <div className="header-contact-editor">
      <div className="header-contact-label">Contact line items</div>
      <p className="header-contact-help">
        Add any items you want. They appear separated by dashes in the preview.
      </p>

      <div className="header-contact-list">
        {items.map((item) => (
          <div key={item.id} className="header-contact-row">
            <RichTextField
              compact
              className="header-contact-rich-text"
              inputClassName="header-contact-input"
              value={item.text}
              placeholder="Email, phone, link label…"
              onChange={(text) => updateItem(item.id, { text })}
            />
            <button
              type="button"
              className={`header-contact-link-btn ${item.link ? 'has-link' : ''}`}
              onClick={() => openLinkPopup(item)}
              title={item.link ? 'Edit link' : 'Add link'}
              aria-label={item.link ? `Edit link for ${item.text || 'item'}` : `Add link for ${item.text || 'item'}`}
            >
              Link
            </button>
            <button
              type="button"
              className="header-contact-remove-btn"
              onClick={() => removeItem(item.id)}
              title="Remove item"
              aria-label={`Remove ${item.text || 'contact item'}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="header-contact-add-btn"
        onClick={() => onChange([...items, createContactItem()])}
      >
        + Add contact item
      </button>

      {linkItem && (
        <div className="link-popup-overlay" onClick={closeLinkPopup}>
          <div
            className="link-popup"
            role="dialog"
            aria-labelledby="link-popup-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="link-popup-title">Link</h3>
            <p className="link-popup-label">
              {linkItem.text.trim() || 'Contact item'}
            </p>
            <label className="field">
              <span>URL</span>
              <input
                type="text"
                value={draftLink}
                placeholder="https://example.com or mailto:you@email.com"
                onChange={(event) => setDraftLink(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveLink()
                  if (event.key === 'Escape') closeLinkPopup()
                }}
                autoFocus
              />
            </label>
            <div className="link-popup-actions">
              {linkItem.link && (
                <button type="button" className="link-popup-clear" onClick={clearLink}>
                  Remove link
                </button>
              )}
              <div className="link-popup-actions-main">
                <button type="button" className="link-popup-cancel" onClick={closeLinkPopup}>
                  Cancel
                </button>
                <button type="button" className="link-popup-save" onClick={saveLink}>
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
