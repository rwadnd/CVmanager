import { useRef, useState } from 'react'
import { fileToCustomFont } from '../lib/customFonts'
import { MAX_CUSTOM_FONT_BYTES } from '../lib/fontStorage'
import type { CustomFont } from '../types/fonts'
import './CustomFontsManager.css'

interface CustomFontsManagerProps {
  fonts: CustomFont[]
  onChange: (fonts: CustomFont[]) => void
}

export function CustomFontsManager({ fonts, onChange }: CustomFontsManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const handleUpload = async (fileList: FileList | null) => {
    const file = fileList?.[0]
    if (!file) return

    setError(null)

    if (file.size > MAX_CUSTOM_FONT_BYTES) {
      setError(`Font file is too large (max ${Math.round(MAX_CUSTOM_FONT_BYTES / (1024 * 1024))} MB).`)
      return
    }

    setIsUploading(true)
    try {
      const uploaded = await fileToCustomFont(file)
      if (fonts.some((font) => font.familyName.toLowerCase() === uploaded.familyName.toLowerCase())) {
        setError(`A font named "${uploaded.familyName}" is already uploaded. Rename it first.`)
        return
      }
      onChange([...fonts, uploaded])
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Failed to upload font.')
    } finally {
      setIsUploading(false)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    }
  }

  const updateFamilyName = (fontId: string, familyName: string) => {
    onChange(
      fonts.map((font) => (font.id === fontId ? { ...font, familyName } : font)),
    )
  }

  const removeFont = (fontId: string) => {
    onChange(fonts.filter((font) => font.id !== fontId))
  }

  return (
    <section className="section-card custom-fonts-card">
      <div className="section-card-head">
        <div>
          <h2>Custom fonts</h2>
          <p>Upload font files and use them in typography settings. TTF and OTF also embed in Word export.</p>
        </div>
      </div>

      <div className="custom-fonts-body">
        <input
          ref={inputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
          className="custom-fonts-file-input"
          onChange={(event) => void handleUpload(event.target.files)}
        />
        <button
          type="button"
          className="custom-fonts-upload-btn"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {isUploading ? 'Uploading…' : 'Upload font file'}
        </button>

        {error && <p className="custom-fonts-error">{error}</p>}

        {fonts.length > 0 ? (
          <ul className="custom-fonts-list">
            {fonts.map((font) => (
              <li key={font.id} className="custom-fonts-item">
                <div className="custom-fonts-item-main">
                  <label className="field compact">
                    <span>Font name</span>
                    <input
                      type="text"
                      value={font.familyName}
                      onChange={(event) => updateFamilyName(font.id, event.target.value)}
                    />
                  </label>
                  <div className="custom-fonts-meta">
                    <span>{font.fileName}</span>
                    {!font.embeddable && <span className="custom-fonts-badge">Preview only</span>}
                  </div>
                  <p
                    className="custom-fonts-preview"
                    style={{ fontFamily: `"${font.familyName.replace(/"/g, '\\"')}"` }}
                  >
                    أبجد هوّز حطي / The quick brown fox
                  </p>
                </div>
                <button
                  type="button"
                  className="custom-fonts-remove-btn"
                  onClick={() => removeFont(font.id)}
                  aria-label={`Remove ${font.familyName}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="custom-fonts-empty">No custom fonts uploaded yet.</p>
        )}
      </div>
    </section>
  )
}
