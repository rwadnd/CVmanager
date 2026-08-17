import { jsPDF } from 'jspdf'
import { collectUsedCustomFonts } from './customFonts'
import { getPageDimensions } from './pageSize'
import { blockSpacing } from './spacing'
import { saveBlob } from './saveFile'
import { isRtl } from './textDirection'
import { parseInlineText, type TextSegment } from './inlineTextFormat'
import type { CvDocument, CvSection, SubSection } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings, PageMargins, TextStyle } from '../types/settings'

const PT_TO_MM = 25.4 / 72
const BULLET_INDENT_MM = 5
const SECTION_RULE_GAP_MM = 0.4

type PdfStandardFont = 'helvetica' | 'times' | 'courier'
type PdfFontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic'

interface PdfMarginsMm {
  top: number
  right: number
  bottom: number
  left: number
}

interface LayoutContext {
  doc: jsPDF
  y: number
  rtl: boolean
  pageWidth: number
  pageHeight: number
  margins: PdfMarginsMm
  contentWidth: number
  fontFamilyToId: Map<string, string>
}

export async function exportCvToPdf(
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[],
  fileName: string,
): Promise<void> {
  const pdf = buildCvPdf(cv, settings, customFonts)
  await saveBlob(pdf.output('blob'), fileName)
}

export function buildCvPdf(
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[] = [],
): jsPDF {
  const pageSize = settings.pageSize ?? 'a4'
  const { widthMm, heightMm } = getPageDimensions(pageSize)
  const rtl = isRtl(settings)
  const margins = getPdfMarginsMm(settings.pageMargins, rtl)

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, heightMm],
    compress: true,
  })

  const fontFamilyToId = registerCustomFonts(doc, settings, customFonts)

  const ctx: LayoutContext = {
    doc,
    y: margins.top,
    rtl,
    pageWidth: widthMm,
    pageHeight: heightMm,
    margins,
    contentWidth: widthMm - margins.left - margins.right,
    fontFamilyToId,
  }

  const { fonts, spacing } = settings

  drawStyledParagraph(
    ctx,
    rtl ? cv.header.fullName : cv.header.fullName.toUpperCase(),
    fonts.name,
    { after: spacing.nameAfter },
  )
  drawStyledParagraph(ctx, cv.header.title, fonts.title, { after: spacing.titleAfter })

  const contactText = cv.header.contactItems
    .map((item) => stripSegments(parseInlineText(item.text)))
    .filter(Boolean)
    .join(' - ')

  if (contactText) {
    drawPlainLine(ctx, contactText, fonts.contact, { after: spacing.contactAfter })
  } else {
    advanceSpacing(ctx, spacing.contactAfter)
  }

  for (const section of cv.sections.filter((item) => item.enabled)) {
    renderSection(ctx, section, settings)
  }

  return doc
}

function registerCustomFonts(
  doc: jsPDF,
  settings: CvSettings,
  customFonts: readonly CustomFont[],
): Map<string, string> {
  const fontFamilyToId = new Map<string, string>()

  for (const font of collectUsedCustomFonts(settings, customFonts)) {
    if (!font.embeddable) {
      continue
    }

    const vfsName = `${font.id}.${font.format === 'opentype' ? 'otf' : 'ttf'}`
    doc.addFileToVFS(vfsName, font.dataBase64)
    doc.addFont(vfsName, font.id, 'normal', 'normal', 'Identity-H')
    doc.addFont(vfsName, font.id, 'bold', 'bold', 'Identity-H')
    doc.addFont(vfsName, font.id, 'italic', 'normal', 'Identity-H')
    doc.addFont(vfsName, font.id, 'bolditalic', 'bold', 'Identity-H')
    fontFamilyToId.set(font.familyName, font.id)
  }

  return fontFamilyToId
}

function getPdfMarginsMm(pageMargins: PageMargins, rtl: boolean): PdfMarginsMm {
  const top = pageMargins.top * 10
  const bottom = pageMargins.bottom * 10
  const left = pageMargins.left * 10
  const right = pageMargins.right * 10

  if (rtl) {
    return { top, bottom, left: right, right: left }
  }

  return { top, bottom, left, right }
}

function ptToMm(pt: number): number {
  return pt * PT_TO_MM
}

function lineHeightMm(style: TextStyle): number {
  return ptToMm(style.fontSize * style.lineHeight)
}

function contentBottom(ctx: LayoutContext): number {
  return ctx.pageHeight - ctx.margins.bottom
}

function ensureSpace(ctx: LayoutContext, heightMm: number): void {
  if (ctx.y + heightMm <= contentBottom(ctx)) {
    return
  }

  ctx.doc.addPage()
  ctx.y = ctx.margins.top
}

function advanceSpacing(ctx: LayoutContext, pt: number): void {
  if (pt <= 0) {
    return
  }
  ctx.y += ptToMm(pt)
}

function advanceBefore(ctx: LayoutContext, pt: number): void {
  if (pt <= 0) {
    return
  }
  ensureSpace(ctx, ptToMm(pt))
  ctx.y += ptToMm(pt)
}

function mapStandardFont(family: string): PdfStandardFont {
  const lower = family.toLowerCase()
  if (
    lower.includes('time') ||
    lower.includes('georgia') ||
    lower.includes('garamond')
  ) {
    return 'times'
  }
  if (lower.includes('courier')) {
    return 'courier'
  }
  return 'helvetica'
}

function resolveFontFace(ctx: LayoutContext, family: string): string {
  return ctx.fontFamilyToId.get(family) ?? mapStandardFont(family)
}

function resolveFontStyle(bold: boolean, italic: boolean, isCustom: boolean): PdfFontStyle {
  if (isCustom) {
    return 'normal'
  }

  if (bold && italic) {
    return 'bolditalic'
  }
  if (bold) {
    return 'bold'
  }
  if (italic) {
    return 'italic'
  }
  return 'normal'
}

function setTextColor(doc: jsPDF, color: string): void {
  const hex = color.replace('#', '')
  if (hex.length !== 6) {
    doc.setTextColor(0, 0, 0)
    return
  }

  doc.setTextColor(
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  )
}

function applyFont(
  ctx: LayoutContext,
  style: TextStyle,
  segment?: Pick<TextSegment, 'bold' | 'italic'>,
): void {
  const bold = segment?.bold ?? style.fontWeight === 'bold'
  const italic = segment?.italic ?? style.fontStyle === 'italic'
  const family = resolveFontFace(ctx, style.fontFamily)
  const isCustom = ctx.fontFamilyToId.has(style.fontFamily)
  const fontStyle = resolveFontStyle(bold, italic, isCustom)

  ctx.doc.setFont(family, fontStyle)
  ctx.doc.setFontSize(style.fontSize)
  setTextColor(ctx.doc, style.color)
}

function stripSegments(segments: TextSegment[]): string {
  return segments.map((segment) => segment.text).join('')
}

function sliceSegmentsForRange(
  segments: TextSegment[],
  start: number,
  end: number,
): TextSegment[] {
  const result: TextSegment[] = []
  let position = 0

  for (const segment of segments) {
    const segmentStart = position
    const segmentEnd = position + segment.text.length

    if (segmentEnd <= start) {
      position = segmentEnd
      continue
    }

    if (segmentStart >= end) {
      break
    }

    const sliceStart = Math.max(0, start - segmentStart)
    const sliceEnd = Math.min(segment.text.length, end - segmentStart)
    result.push({
      ...segment,
      text: segment.text.slice(sliceStart, sliceEnd),
    })
    position = segmentEnd
  }

  return result
}

function drawSegmentLine(
  ctx: LayoutContext,
  segments: TextSegment[],
  style: TextStyle,
  y: number,
  options?: { maxWidth?: number; startX?: number },
): void {
  const widths = segments.map((segment) => {
    applyFont(ctx, style, segment)
    return ctx.doc.getTextWidth(segment.text)
  })

  const totalWidth = widths.reduce((sum, width) => sum + width, 0)
  const maxWidth = options?.maxWidth ?? totalWidth
  const startX =
    options?.startX ??
    (ctx.rtl ? ctx.pageWidth - ctx.margins.right - maxWidth : ctx.margins.left)

  let x = ctx.rtl ? startX + maxWidth : startX

  segments.forEach((segment, index) => {
    if (!segment.text) {
      return
    }

    applyFont(ctx, style, segment)
    const width = widths[index]
    let drawX = x

    if (ctx.rtl) {
      x -= width
      drawX = x
      ctx.doc.text(segment.text, drawX, y, { baseline: 'top' })
    } else {
      ctx.doc.text(segment.text, drawX, y, { baseline: 'top' })
      x += width
    }

    if (segment.underline) {
      const underlineY = y + ptToMm(style.fontSize) + 0.2
      ctx.doc.setDrawColor(...textColorTuple(style.color))
      ctx.doc.setLineWidth(0.15)
      ctx.doc.line(drawX, underlineY, drawX + width, underlineY)
    }
  })
}

function textColorTuple(color: string): [number, number, number] {
  const hex = color.replace('#', '')
  if (hex.length !== 6) {
    return [0, 0, 0]
  }

  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

function drawStyledParagraph(
  ctx: LayoutContext,
  text: string,
  style: TextStyle,
  spacing?: { before?: number; after?: number },
  options?: { maxWidth?: number },
): void {
  const trimmed = text.trim()
  if (!trimmed) {
    return
  }

  advanceBefore(ctx, spacing?.before ?? 0)

  const maxWidth = options?.maxWidth ?? ctx.contentWidth
  const segments = parseInlineText(trimmed)
  const plain = stripSegments(segments)
  const lines = ctx.doc.splitTextToSize(plain, maxWidth) as string[]
  const lineHeight = lineHeightMm(style)

  let offset = 0
  for (const line of lines) {
    ensureSpace(ctx, lineHeight)
    drawSegmentLine(ctx, sliceSegmentsForRange(segments, offset, offset + line.length), style, ctx.y, {
      maxWidth,
    })
    offset += line.length
    ctx.y += lineHeight
  }

  advanceSpacing(ctx, spacing?.after ?? 0)
}

function drawPlainLine(
  ctx: LayoutContext,
  text: string,
  style: TextStyle,
  spacing?: { before?: number; after?: number },
  options?: { maxWidth?: number },
): void {
  drawStyledParagraph(ctx, text, style, spacing, options)
}

function drawTitleDateRow(
  ctx: LayoutContext,
  title: string,
  date: string,
  titleStyle: TextStyle,
  dateStyle: TextStyle,
  spacing: { before: number; after: number },
): void {
  const titleText = stripSegments(parseInlineText(title)).trim()
  const dateText = stripSegments(parseInlineText(date)).trim()

  if (!titleText && !dateText) {
    return
  }

  advanceBefore(ctx, spacing.before)

  const rowHeight = Math.max(lineHeightMm(titleStyle), lineHeightMm(dateStyle))
  ensureSpace(ctx, rowHeight)

  if (titleText) {
    applyFont(ctx, dateStyle, { bold: false, italic: dateStyle.fontStyle === 'italic' })
    const dateWidth = dateText ? ctx.doc.getTextWidth(dateText) + 4 : 0
    drawSegmentLine(ctx, parseInlineText(titleText), titleStyle, ctx.y, {
      maxWidth: Math.max(ctx.contentWidth - dateWidth, ctx.contentWidth * 0.5),
    })
  }

  if (dateText) {
    applyFont(ctx, dateStyle, { bold: false, italic: dateStyle.fontStyle === 'italic' })
    const dateWidth = ctx.doc.getTextWidth(dateText)
    const x = ctx.rtl ? ctx.margins.left : ctx.pageWidth - ctx.margins.right - dateWidth
    ctx.doc.text(dateText, x, ctx.y, { baseline: 'top' })
  }

  ctx.y += rowHeight
  advanceSpacing(ctx, spacing.after)
}

function drawSectionHeader(ctx: LayoutContext, text: string, settings: CvSettings): void {
  const { fonts, spacing } = settings
  const rtl = isRtl(settings)
  const headerText = rtl ? text.trim() : text.trim().toUpperCase()

  if (!headerText) {
    return
  }

  advanceBefore(ctx, spacing.sectionBefore)

  const style = fonts.sectionHeader
  const lineHeight = lineHeightMm(style)
  ensureSpace(ctx, lineHeight + SECTION_RULE_GAP_MM + 0.4)

  drawSegmentLine(ctx, parseInlineText(headerText), style, ctx.y, {
    maxWidth: ctx.contentWidth,
  })
  ctx.y += lineHeight + SECTION_RULE_GAP_MM

  const [r, g, b] = textColorTuple(style.color)
  ctx.doc.setDrawColor(r, g, b)
  ctx.doc.setLineWidth(0.25)
  ctx.doc.line(ctx.margins.left, ctx.y, ctx.pageWidth - ctx.margins.right, ctx.y)
  ctx.y += 0.4

  advanceSpacing(ctx, spacing.sectionAfter)
}

function drawSeparator(ctx: LayoutContext, settings: CvSettings): void {
  const { fonts, spacing } = settings
  const gap = blockSpacing(spacing, 'separator')

  advanceBefore(ctx, gap.before)
  ensureSpace(ctx, 0.8)

  const [r, g, b] = textColorTuple(fonts.sectionHeader.color)
  ctx.doc.setDrawColor(r, g, b)
  ctx.doc.setLineWidth(0.2)
  ctx.doc.line(ctx.margins.left, ctx.y, ctx.pageWidth - ctx.margins.right, ctx.y)
  ctx.y += 0.4

  advanceSpacing(ctx, gap.after)
}

function drawBulletLine(
  ctx: LayoutContext,
  text: string,
  style: TextStyle,
  spacing: { before: number; after: number },
  bullet: string,
): void {
  const trimmed = text.trim()
  if (!trimmed) {
    return
  }

  advanceBefore(ctx, spacing.before)

  const textX = ctx.rtl
    ? ctx.pageWidth - ctx.margins.right - BULLET_INDENT_MM
    : ctx.margins.left + BULLET_INDENT_MM
  const textWidth = ctx.contentWidth - BULLET_INDENT_MM
  const segments = parseInlineText(trimmed)
  const plain = stripSegments(segments)
  const lines = ctx.doc.splitTextToSize(plain, textWidth) as string[]
  const lineHeight = lineHeightMm(style)

  let offset = 0
  lines.forEach((line, index) => {
    ensureSpace(ctx, lineHeight)

    if (index === 0) {
      applyFont(ctx, style)
      const bulletX = ctx.rtl ? ctx.pageWidth - ctx.margins.right - 1.5 : ctx.margins.left + 1.5
      ctx.doc.text(bullet, bulletX, ctx.y, { baseline: 'top' })
    }

    drawSegmentLine(ctx, sliceSegmentsForRange(segments, offset, offset + line.length), style, ctx.y, {
      maxWidth: textWidth,
      startX: textX,
    })

    offset += line.length
    ctx.y += lineHeight
  })

  advanceSpacing(ctx, spacing.after)
}

function renderSection(ctx: LayoutContext, section: CvSection, settings: CvSettings): void {
  drawSectionHeader(ctx, section.header, settings)

  for (const subSection of section.subSections) {
    renderSubSection(ctx, subSection, settings)
  }
}

function renderSubSection(ctx: LayoutContext, subSection: SubSection, settings: CvSettings): void {
  const { fonts, spacing } = settings

  switch (subSection.type) {
    case 'paragraph': {
      if (!subSection.text.trim()) return
      const gap = blockSpacing(spacing, 'paragraph')
      drawStyledParagraph(ctx, subSection.text, fonts.body, gap)
      return
    }
    case 'header': {
      const gap = blockSpacing(spacing, 'header')
      drawTitleDateRow(
        ctx,
        subSection.text,
        subSection.date,
        fonts.sectionHeader,
        fonts.entryDate,
        gap,
      )
      return
    }
    case 'line': {
      if (!subSection.text.trim()) return
      const gap = blockSpacing(spacing, 'line')
      drawStyledParagraph(ctx, subSection.text, fonts.body, gap)
      return
    }
    case 'separator': {
      drawSeparator(ctx, settings)
      return
    }
    case 'bullets': {
      const items = subSection.items.filter((item) => item.trim())
      items.forEach((item, index) => {
        const gap = blockSpacing(spacing, 'bullet', {
          isFirstListItem: index === 0,
          isLastListItem: index === items.length - 1,
        })
        drawBulletLine(ctx, item, fonts.listItem, gap, '•')
      })
      return
    }
    case 'numbered': {
      const items = subSection.items.filter((item) => item.trim())
      items.forEach((item, index) => {
        const gap = blockSpacing(spacing, 'bullet', {
          isFirstListItem: index === 0,
          isLastListItem: index === items.length - 1,
        })
        drawBulletLine(ctx, item, fonts.listItem, gap, `${index + 1}.`)
      })
      return
    }
    case 'entry': {
      if (subSection.title.trim() || subSection.date.trim()) {
        const headerGap = blockSpacing(spacing, 'header')
        drawTitleDateRow(
          ctx,
          subSection.title,
          subSection.date,
          fonts.entryTitle,
          fonts.entryDate,
          headerGap,
        )
      }

      if (subSection.context.trim()) {
        const contextGap = blockSpacing(spacing, 'context')
        drawStyledParagraph(ctx, subSection.context, fonts.entryContext, contextGap)
      }

      const bullets = subSection.bullets.filter((item) => item.trim())
      bullets.forEach((item, index) => {
        const gap = blockSpacing(spacing, 'bullet', {
          isFirstListItem: index === 0,
          isLastListItem: index === bullets.length - 1,
        })
        drawBulletLine(ctx, item, fonts.listItem, gap, '•')
      })
    }
  }
}
