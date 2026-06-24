export type CustomFontFormat = 'truetype' | 'opentype' | 'woff' | 'woff2'

export interface CustomFont {
  id: string
  familyName: string
  fileName: string
  format: CustomFontFormat
  dataBase64: string
  /** TTF/OTF can be embedded in Word export; WOFF formats are preview-only. */
  embeddable: boolean
}
