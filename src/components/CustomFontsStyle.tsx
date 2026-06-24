import { fontFaceCss } from '../lib/customFonts'
import type { CustomFont } from '../types/fonts'

interface CustomFontsStyleProps {
  fonts: readonly CustomFont[]
}

export function CustomFontsStyle({ fonts }: CustomFontsStyleProps) {
  if (fonts.length === 0) {
    return null
  }

  return <style>{fonts.map((font) => fontFaceCss(font)).join('\n')}</style>
}
