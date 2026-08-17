import { useEffect } from 'react'
import { fontFaceCss, registerCustomFontFaces } from '../lib/customFonts'
import type { CustomFont } from '../types/fonts'

interface CustomFontsStyleProps {
  fonts: readonly CustomFont[]
}

export function CustomFontsStyle({ fonts }: CustomFontsStyleProps) {
  useEffect(() => {
    if (fonts.length === 0) {
      return
    }

    const controller = new AbortController()
    const registered = registerCustomFontFaces(fonts, controller.signal)

    return () => {
      controller.abort()
      void registered.then((faces) => {
        for (const face of faces) {
          document.fonts.delete(face)
        }
      })
    }
  }, [fonts])

  if (fonts.length === 0) {
    return null
  }

  return <style>{fonts.map((font) => fontFaceCss(font)).join('\n')}</style>
}
