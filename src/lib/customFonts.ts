import { createId } from './id'
import type { CustomFont, CustomFontFormat } from '../types/fonts'
import type { CvSettings, TextStyleKey } from '../types/settings'

const MIME_TO_FORMAT: Record<string, CustomFontFormat> = {
  'font/ttf': 'truetype',
  'application/x-font-ttf': 'truetype',
  'font/otf': 'opentype',
  'application/x-font-opentype': 'opentype',
  'application/vnd.ms-opentype': 'opentype',
  'font/woff': 'woff',
  'application/font-woff': 'woff',
  'font/woff2': 'woff2',
  'application/font-woff2': 'woff2',
}

const EXT_TO_FORMAT: Record<string, CustomFontFormat> = {
  ttf: 'truetype',
  otf: 'opentype',
  woff: 'woff',
  woff2: 'woff2',
}

export function detectFontFormat(file: File): CustomFontFormat | null {
  const mimeFormat = MIME_TO_FORMAT[file.type]
  if (mimeFormat) return mimeFormat

  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_TO_FORMAT[extension] ?? null
}

export function defaultFamilyName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '').trim()
  return base.replace(/[-_]+/g, ' ').trim() || 'Custom font'
}

export async function fileToCustomFont(file: File): Promise<CustomFont> {
  const format = detectFontFormat(file)
  if (!format) {
    throw new Error('Unsupported font format. Use .ttf, .otf, .woff, or .woff2.')
  }

  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  const dataBase64 = bytesToBase64(bytes)

  let familyName = defaultFamilyName(file.name)
  try {
    const probe = new FontFace(`probe-${createId('font')}`, bytes)
    await probe.load()
    if (probe.family && probe.family !== 'probe') {
      familyName = probe.family.replace(/^["']|["']$/g, '')
    }
  } catch {
    // Fall back to filename-based family name.
  }

  return {
    id: createId('font'),
    familyName,
    fileName: file.name,
    format,
    dataBase64,
    embeddable: format === 'truetype' || format === 'opentype',
  }
}

export function customFontFamilyNames(customFonts: readonly CustomFont[]): string[] {
  return customFonts.map((font) => font.familyName)
}

export function isCustomFontFamily(familyName: string, customFonts: readonly CustomFont[]): boolean {
  return customFonts.some((font) => font.familyName === familyName)
}

export function collectUsedCustomFonts(
  settings: CvSettings,
  customFonts: readonly CustomFont[],
): CustomFont[] {
  return collectReferencedCustomFonts(settings, customFonts).filter((font) => font.embeddable)
}

export function collectReferencedCustomFonts(
  settings: CvSettings,
  customFonts: readonly CustomFont[],
): CustomFont[] {
  const usedNames = new Set(
    (Object.keys(settings.fonts) as TextStyleKey[]).map((key) => settings.fonts[key].fontFamily),
  )

  return customFonts.filter((font) => usedNames.has(font.familyName))
}

export function fontFaceCss(font: CustomFont): string {
  const mime =
    font.format === 'woff2'
      ? 'font/woff2'
      : font.format === 'woff'
        ? 'font/woff'
        : font.format === 'opentype'
          ? 'font/otf'
          : 'font/ttf'

  const family = cssEscapeFamily(font.familyName)
  return `@font-face{font-family:${family};src:url(data:${mime};base64,${font.dataBase64}) format('${font.format}');font-display:swap;}`
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return window.btoa(binary)
}

function cssEscapeFamily(name: string): string {
  return `"${name.replace(/"/g, '\\"')}"`
}
