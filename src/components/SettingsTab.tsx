import { defaultSettings } from '../data/defaultSettings'
import { SPACING_GROUPS } from '../lib/spacing'
import type { CustomFont } from '../types/fonts'
import type { CvSettings, SpacingSettings, TextStyle, TextStyleKey, TextDirection } from '../types/settings'
import { TEXT_DIRECTION_OPTIONS, TEXT_STYLE_LABELS } from '../types/settings'
import { CustomFontsManager } from './CustomFontsManager'
import { FontFamilySelect } from './FontFamilySelect'
import './SettingsTab.css'

interface SettingsTabProps {
  settings: CvSettings
  customFonts: CustomFont[]
  onCustomFontsChange: (fonts: CustomFont[]) => void
  onChange: (settings: CvSettings) => void
}

export function SettingsTab({
  settings,
  customFonts,
  onCustomFontsChange,
  onChange,
}: SettingsTabProps) {
  const updateMargins = (field: keyof CvSettings['pageMargins'], value: number) => {
    onChange({
      ...settings,
      pageMargins: { ...settings.pageMargins, [field]: value },
    })
  }

  const updateSpacing = (field: keyof SpacingSettings, value: number) => {
    onChange({
      ...settings,
      spacing: { ...settings.spacing, [field]: value },
    })
  }

  const updateTextDirection = (textDirection: TextDirection) => {
    onChange({
      ...settings,
      textDirection,
    })
  }

  const updateFont = (key: TextStyleKey, style: TextStyle) => {
    onChange({
      ...settings,
      fonts: { ...settings.fonts, [key]: style },
    })
  }

  const resetSettings = () => onChange(defaultSettings)

  return (
    <>
      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Language &amp; direction</h2>
            <p>
              Switch to Arabic to flip the entire CV layout right-to-left in preview and exports.
              Use an Arabic-capable font (e.g. Traditional Arabic, Tahoma) in Typography below.
            </p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="settings-direction">
            {TEXT_DIRECTION_OPTIONS.map((option) => (
              <label key={option.value} className="settings-direction-option">
                <input
                  type="radio"
                  name="text-direction"
                  value={option.value}
                  checked={(settings.textDirection ?? 'ltr') === option.value}
                  onChange={() => updateTextDirection(option.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Page margins</h2>
            <p>All four margins in centimeters (default Word is 2.54 cm).</p>
          </div>
          <button type="button" className="ghost-btn" onClick={resetSettings}>
            Reset all
          </button>
        </div>
        <div className="section-card-body">
          <div className="settings-grid">
            <NumberField
              label="Top"
              value={settings.pageMargins.top}
              min={0}
              max={10}
              step={0.1}
              unit="cm"
              onChange={(value) => updateMargins('top', value)}
            />
            <NumberField
              label="Right"
              value={settings.pageMargins.right}
              min={0}
              max={10}
              step={0.1}
              unit="cm"
              onChange={(value) => updateMargins('right', value)}
            />
            <NumberField
              label="Bottom"
              value={settings.pageMargins.bottom}
              min={0}
              max={10}
              step={0.1}
              unit="cm"
              onChange={(value) => updateMargins('bottom', value)}
            />
            <NumberField
              label="Left"
              value={settings.pageMargins.left}
              min={0}
              max={10}
              step={0.1}
              unit="cm"
              onChange={(value) => updateMargins('left', value)}
            />
          </div>
        </div>
      </section>

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Spacing</h2>
            <p>Control vertical gaps around each part of your CV, in points.</p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="spacing-groups">
            {SPACING_GROUPS.map((group) => (
              <div key={group.title} className="spacing-group">
                <div className="spacing-group-head">
                  <h3>{group.title}</h3>
                  <p>{group.description}</p>
                </div>
                <div
                  className={`spacing-group-pairs ${
                    group.pairs.length > 1 ? 'spacing-group-pairs--multi' : 'spacing-group-pairs--single'
                  }`}
                >
                  {group.pairs.map((pair) => (
                    <div key={pair.label} className="spacing-pair">
                      <span className="spacing-pair-label">{pair.label}</span>
                      <div className="spacing-pair-fields">
                        {pair.before && (
                          <NumberField
                            label="Before"
                            value={settings.spacing[pair.before]}
                            min={0}
                            max={72}
                            step={1}
                            unit="pt"
                            onChange={(value) => updateSpacing(pair.before!, value)}
                          />
                        )}
                        {pair.between && (
                          <NumberField
                            label="Between"
                            value={settings.spacing[pair.between]}
                            min={0}
                            max={72}
                            step={1}
                            unit="pt"
                            onChange={(value) => updateSpacing(pair.between!, value)}
                          />
                        )}
                        {pair.after && (
                          <NumberField
                            label="After"
                            value={settings.spacing[pair.after]}
                            min={0}
                            max={72}
                            step={1}
                            unit="pt"
                            onChange={(value) => updateSpacing(pair.after!, value)}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CustomFontsManager fonts={customFonts} onChange={onCustomFontsChange} />

      <section className="section-card">
        <div className="section-card-head">
          <div>
            <h2>Typography</h2>
            <p>Font settings for each text type in the document.</p>
          </div>
        </div>
        <div className="section-card-body">
          <div className="font-settings-list">
            {(Object.keys(TEXT_STYLE_LABELS) as TextStyleKey[]).map((key) => (
              <TextStyleEditor
                key={key}
                label={TEXT_STYLE_LABELS[key]}
                style={settings.fonts[key]}
                customFonts={customFonts}
                onChange={(style) => updateFont(key, style)}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (value: number) => void
}

function NumberField({ label, value, min, max, step, unit, onChange }: NumberFieldProps) {
  return (
    <label className="field compact number-field">
      <span>
        {label} ({unit})
      </span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

interface TextStyleEditorProps {
  label: string
  style: TextStyle
  customFonts: CustomFont[]
  onChange: (style: TextStyle) => void
}

function TextStyleEditor({ label, style, customFonts, onChange }: TextStyleEditorProps) {
  const update = <K extends keyof TextStyle>(field: K, value: TextStyle[K]) => {
    onChange({ ...style, [field]: value })
  }

  return (
    <details className="text-style-editor">
      <summary>{label}</summary>
      <div className="text-style-fields">
        <label className="field compact">
          <span>Font family</span>
          <FontFamilySelect
            value={style.fontFamily}
            customFonts={customFonts}
            onChange={(value) => update('fontFamily', value)}
          />
        </label>
        <NumberField
          label="Size"
          value={style.fontSize}
          min={6}
          max={48}
          step={0.5}
          unit="pt"
          onChange={(value) => update('fontSize', value)}
        />
        <label className="field compact">
          <span>Weight</span>
          <select
            value={style.fontWeight}
            onChange={(event) => update('fontWeight', event.target.value as TextStyle['fontWeight'])}
          >
            <option value="normal">Normal</option>
            <option value="bold">Bold</option>
          </select>
        </label>
        <label className="field compact">
          <span>Style</span>
          <select
            value={style.fontStyle}
            onChange={(event) => update('fontStyle', event.target.value as TextStyle['fontStyle'])}
          >
            <option value="normal">Normal</option>
            <option value="italic">Italic</option>
          </select>
        </label>
        <NumberField
          label="Line height"
          value={style.lineHeight}
          min={1}
          max={3}
          step={0.05}
          unit="×"
          onChange={(value) => update('lineHeight', value)}
        />
        <NumberField
          label="Letter spacing"
          value={style.letterSpacing}
          min={-0.1}
          max={0.3}
          step={0.01}
          unit="em"
          onChange={(value) => update('letterSpacing', value)}
        />
        <label className="field compact">
          <span>Color</span>
          <input
            type="color"
            value={style.color}
            onChange={(event) => update('color', event.target.value)}
          />
        </label>
      </div>
    </details>
  )
}
