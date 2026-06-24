import { FONT_FAMILY_OPTIONS } from '../types/settings'
import type { CustomFont } from '../types/fonts'

interface FontFamilySelectProps {
  value: string
  customFonts: readonly CustomFont[]
  onChange: (value: string) => void
}

export function FontFamilySelect({ value, customFonts, onChange }: FontFamilySelectProps) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <optgroup label="Built-in">
        {FONT_FAMILY_OPTIONS.map((font) => (
          <option key={font} value={font}>
            {font}
          </option>
        ))}
      </optgroup>
      {customFonts.length > 0 && (
        <optgroup label="Uploaded">
          {customFonts.map((font) => (
            <option key={font.id} value={font.familyName}>
              {font.familyName}
            </option>
          ))}
        </optgroup>
      )}
      {value && !FONT_FAMILY_OPTIONS.includes(value) && !customFonts.some((f) => f.familyName === value) && (
        <option value={value}>{value}</option>
      )}
    </select>
  )
}
