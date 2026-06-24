import type { ReactNode } from 'react'
import { createElement, Fragment } from 'react'
import type { TextStyle } from '../types/settings'
import { TextRun } from 'docx'
import { ptToDocxSize } from './settingsStyle'

export type InlineFormat = 'bold' | 'italic' | 'underline'

export interface TextSegment {
  text: string
  bold: boolean
  italic: boolean
  underline: boolean
}

export const FORMAT_MARKERS: Record<InlineFormat, string> = {
  bold: '**',
  italic: '*',
  underline: '++',
}

const TOKEN_PATTERN = /(\*\*[^*]+?\*\*|\*[^*]+?\*|\+\+[^+]+?\+\+)/g

export function parseInlineText(text: string): TextSegment[] {
  if (!text) {
    return []
  }

  const segments: TextSegment[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  const pattern = new RegExp(TOKEN_PATTERN.source, 'g')
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push(plainSegment(text.slice(lastIndex, match.index)))
    }

    const token = match[0]
    const inner = unwrapToken(token)
    if (inner !== null) {
      segments.push({
        text: inner.text,
        bold: inner.bold,
        italic: inner.italic,
        underline: inner.underline,
      })
    } else {
      segments.push(plainSegment(token))
    }

    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    segments.push(plainSegment(text.slice(lastIndex)))
  }

  return mergeAdjacentSegments(segments)
}

function plainSegment(text: string): TextSegment {
  return { text, bold: false, italic: false, underline: false }
}

function unwrapToken(token: string): TextSegment | null {
  if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
    return { text: token.slice(2, -2), bold: true, italic: false, underline: false }
  }

  if (token.startsWith('++') && token.endsWith('++') && token.length > 4) {
    return { text: token.slice(2, -2), bold: false, italic: false, underline: true }
  }

  if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
    return { text: token.slice(1, -1), bold: false, italic: true, underline: false }
  }

  return null
}

function mergeAdjacentSegments(segments: TextSegment[]): TextSegment[] {
  if (segments.length === 0) {
    return segments
  }

  const merged: TextSegment[] = [segments[0]]
  for (let index = 1; index < segments.length; index += 1) {
    const current = segments[index]
    const previous = merged[merged.length - 1]

    if (
      previous.bold === current.bold &&
      previous.italic === current.italic &&
      previous.underline === current.underline
    ) {
      previous.text += current.text
    } else {
      merged.push(current)
    }
  }

  return merged
}

export function toggleInlineFormat(
  value: string,
  start: number,
  end: number,
  format: InlineFormat,
): { value: string; selectionStart: number; selectionEnd: number } {
  const marker = FORMAT_MARKERS[format]
  const markerLength = marker.length
  const selected = value.slice(start, end)
  const before = value.slice(0, start)
  const after = value.slice(end)

  const wrapped =
    before.endsWith(marker) && after.startsWith(marker) && selected.length > 0

  if (wrapped) {
    const nextValue = before.slice(0, -markerLength) + selected + after.slice(markerLength)
    return {
      value: nextValue,
      selectionStart: start - markerLength,
      selectionEnd: end - markerLength,
    }
  }

  const nextValue = before + marker + selected + marker + after
  if (selected.length === 0) {
    const cursor = start + markerLength
    return {
      value: nextValue,
      selectionStart: cursor,
      selectionEnd: cursor,
    }
  }

  return {
    value: nextValue,
    selectionStart: start + markerLength,
    selectionEnd: end + markerLength,
  }
}

export function renderInlineText(text: string): ReactNode {
  const segments = parseInlineText(text)
  if (segments.length === 0) {
    return text
  }

  return createElement(
    Fragment,
    null,
    ...segments.map((segment, index) => {
      if (!segment.bold && !segment.italic && !segment.underline) {
        return createElement(Fragment, { key: index }, segment.text)
      }

      const classNames = [
        segment.bold ? 'cv-inline-bold' : '',
        segment.italic ? 'cv-inline-italic' : '',
        segment.underline ? 'cv-inline-underline' : '',
      ]
        .filter(Boolean)
        .join(' ')

      return createElement('span', { key: index, className: classNames }, segment.text)
    }),
  )
}

export function styledDocxTextRuns(
  text: string,
  style: TextStyle,
  options?: { uppercase?: boolean; runStyle?: string; rtl?: boolean },
): TextRun[] {
  const segments = parseInlineText(text)
  if (segments.length === 0) {
    return [
      baseTextRun(options?.uppercase ? text.toUpperCase() : text, style, {
        runStyle: options?.runStyle,
        rtl: options?.rtl,
      }),
    ]
  }

  return segments.map((segment) => {
    const segmentText = options?.uppercase ? segment.text.toUpperCase() : segment.text
    return new TextRun({
      text: segmentText,
      font: style.fontFamily,
      size: ptToDocxSize(style.fontSize),
      bold: style.fontWeight === 'bold' || segment.bold,
      italics: style.fontStyle === 'italic' || segment.italic,
      underline: segment.underline ? { type: 'single' } : undefined,
      color: style.color.replace('#', ''),
      style: options?.runStyle,
      rightToLeft: options?.rtl,
    })
  })
}

function baseTextRun(
  text: string,
  style: TextStyle,
  options?: { runStyle?: string; rtl?: boolean },
): TextRun {
  return new TextRun({
    text,
    font: style.fontFamily,
    size: ptToDocxSize(style.fontSize),
    bold: style.fontWeight === 'bold',
    italics: style.fontStyle === 'italic',
    color: style.color.replace('#', ''),
    style: options?.runStyle,
    rightToLeft: options?.rtl,
  })
}

export function stripInlineMarkup(text: string): string {
  return parseInlineText(text)
    .map((segment) => segment.text)
    .join('')
}
