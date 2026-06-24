import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import type { CvDocument, CvSection, CvTemplate, SubSection } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings } from '../types/settings'
import { exportCvToWord } from './cvDocument'
import { parseInlineText, stripInlineMarkup } from './inlineTextFormat'
import { getPageDimensions } from './pageSize'
import { settingsToPageStyle } from './settingsStyle'
import { documentLang, isRtl } from './textDirection'
import { saveBlob, saveText } from './saveFile'

export type ExportFormatId = 'docx' | 'pdf' | 'txt' | 'html'

export interface ExportFormatOption {
  id: ExportFormatId
  label: string
  extension: string
  description: string
}

export const EXPORT_FORMATS: ExportFormatOption[] = [
  {
    id: 'docx',
    label: 'Word document',
    extension: '.docx',
    description: 'Editable file for Microsoft Word and Google Docs.',
  },
  {
    id: 'pdf',
    label: 'PDF',
    extension: '.pdf',
    description: 'Fixed layout matching the live preview pages.',
  },
  {
    id: 'txt',
    label: 'Plain text',
    extension: '.txt',
    description: 'Simple text version without formatting.',
  },
  {
    id: 'html',
    label: 'HTML page',
    extension: '.html',
    description: 'Standalone web page you can open in any browser.',
  },
]

export function canExportCv(cv: CvDocument): boolean {
  return (
    cv.header.fullName.trim().length > 0 &&
    cv.sections.some((section) => section.enabled && section.subSections.length > 0)
  )
}

export function getCvExportBaseName(cv: CvDocument, template: CvTemplate): string {
  const slug = cv.header.fullName.trim().replace(/\s+/g, '-').toLowerCase() || 'cv'
  return `cv-${slug}-${template}`
}

function downloadText(content: string, fileName: string, mimeType: string): void {
  void saveText(content, fileName, mimeType)
}

export async function exportCv(
  format: ExportFormatId,
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[],
  template: CvTemplate,
): Promise<void> {
  const baseName = getCvExportBaseName(cv, template)

  switch (format) {
    case 'docx':
      await exportCvToWord(cv, settings, customFonts, `${baseName}.docx`)
      return
    case 'pdf':
      await exportCvToPdf(settings, `${baseName}.pdf`)
      return
    case 'txt':
      downloadText(buildCvPlainText(cv), `${baseName}.txt`, 'text/plain;charset=utf-8')
      return
    case 'html':
      downloadText(buildCvHtml(cv, settings, customFonts), `${baseName}.html`, 'text/html;charset=utf-8')
      return
  }
}

export async function exportCvToPdf(settings: CvSettings, fileName: string): Promise<void> {
  const pages = Array.from(
    document.querySelectorAll<HTMLElement>('.preview-page-wrap .preview-page'),
  )

  if (pages.length === 0) {
    throw new Error('Preview is not ready. Open the preview pane and try again.')
  }

  const pageSize = settings.pageSize ?? 'a4'
  const { widthMm, heightMm } = getPageDimensions(pageSize)
  const previewPages = document.querySelector<HTMLElement>('.preview-pages')
  const previousZoom = previewPages?.style.zoom ?? ''

  if (previewPages) {
    previewPages.style.zoom = '1'
  }

  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [widthMm, heightMm],
    })

    for (let index = 0; index < pages.length; index += 1) {
      const canvas = await html2canvas(pages[index], {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      })

      const imageData = canvas.toDataURL('image/png')
      if (index > 0) {
        pdf.addPage([widthMm, heightMm], 'portrait')
      }

      pdf.addImage(imageData, 'PNG', 0, 0, widthMm, heightMm, undefined, 'FAST')
    }

    const pdfBlob = pdf.output('blob')
    await saveBlob(pdfBlob, fileName)
  } finally {
    if (previewPages) {
      previewPages.style.zoom = previousZoom
    }
  }
}

export function buildCvPlainText(cv: CvDocument): string {
  const lines: string[] = []

  lines.push(stripInlineMarkup(cv.header.fullName).trim())
  lines.push(stripInlineMarkup(cv.header.title).trim())

  const contactLine = cv.header.contactItems
    .map((item) => stripInlineMarkup(item.text).trim())
    .filter(Boolean)
    .join(' - ')

  if (contactLine) {
    lines.push(contactLine)
  }

  lines.push('')

  for (const section of cv.sections.filter((item) => item.enabled)) {
    lines.push(stripInlineMarkup(section.header).trim().toUpperCase())
    lines.push('')

    for (const subSection of section.subSections) {
      lines.push(...subSectionToPlainLines(subSection))
      lines.push('')
    }
  }

  return lines.join('\n').trimEnd()
}

function subSectionToPlainLines(subSection: SubSection): string[] {
  switch (subSection.type) {
    case 'paragraph':
      return subSection.text.trim() ? [stripInlineMarkup(subSection.text)] : []
    case 'header': {
      const parts = [stripInlineMarkup(subSection.text), stripInlineMarkup(subSection.date)]
        .map((part) => part.trim())
        .filter(Boolean)
      return parts.length > 0 ? [parts.join(' · ')] : []
    }
    case 'line':
      return subSection.text.trim() ? [stripInlineMarkup(subSection.text)] : []
    case 'separator':
      return ['---']
    case 'bullets':
      return subSection.items
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => `• ${stripInlineMarkup(item)}`)
    case 'numbered':
      return subSection.items
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item, index) => `${index + 1}. ${stripInlineMarkup(item)}`)
    case 'entry': {
      const lines: string[] = []
      const titleLine = [stripInlineMarkup(subSection.title), stripInlineMarkup(subSection.date)]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' · ')

      if (titleLine) {
        lines.push(titleLine)
      }

      if (subSection.context.trim()) {
        lines.push(stripInlineMarkup(subSection.context))
      }

      lines.push(
        ...subSection.bullets
          .map((item) => item.trim())
          .filter(Boolean)
          .map((item) => `• ${stripInlineMarkup(item)}`),
      )

      return lines
    }
  }
}

export function buildCvHtml(
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[],
): string {
  const rtl = isRtl(settings)
  const lang = documentLang(settings)
  const pageStyle = settingsToPageStyle(settings, customFonts)
  const styleEntries = Object.entries(pageStyle)
    .map(([key, value]) => `${key}: ${value};`)
    .join('\n      ')

  const body = [
    renderHeaderHtml(cv),
    ...cv.sections
      .filter((section) => section.enabled)
      .map((section) => renderSectionHtml(section)),
  ].join('\n')

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(stripInlineMarkup(cv.header.fullName) || 'CV')}</title>
    <style>
      :root {
        ${styleEntries}
      }
      body {
        margin: 0;
        padding: 2rem;
        background: #e8eaed;
        font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      }
      .cv-page {
        max-width: 210mm;
        margin: 0 auto;
        background: #fff;
        padding:
          var(--page-margin-top, 2.54cm)
          var(--page-margin-inline-end, var(--page-margin-right, 2.54cm))
          var(--page-margin-bottom, 2.54cm)
          var(--page-margin-inline-start, var(--page-margin-left, 2.54cm));
        color: #000;
        text-align: start;
      }
      h1 {
        margin: 0 0 var(--spacing-name-after, 4pt);
        font-family: var(--font-name-family);
        font-size: var(--font-name-size);
        font-weight: var(--font-name-weight);
        text-transform: ${rtl ? 'none' : 'uppercase'};
        color: var(--font-name-color);
      }
      .cv-title {
        margin: 0 0 var(--spacing-title-after, 6pt);
        font-family: var(--font-title-family);
        font-size: var(--font-title-size);
        font-weight: var(--font-title-weight);
        color: var(--font-title-color);
      }
      .cv-contact {
        margin: 0 0 var(--spacing-contact-after, 16pt);
        font-family: var(--font-contact-family);
        font-size: var(--font-contact-size);
        color: var(--font-contact-color);
      }
      h2 {
        margin: var(--spacing-section-before, 12pt) 0 var(--spacing-section-after, 4pt);
        border-bottom: 1px solid var(--font-sectionHeader-color, #3f3f46);
        font-family: var(--font-sectionHeader-family);
        font-size: var(--font-sectionHeader-size);
        text-transform: ${rtl ? 'none' : 'uppercase'};
        color: var(--font-sectionHeader-color);
      }
      p, li {
        font-family: var(--font-body-family);
        font-size: var(--font-body-size);
        line-height: var(--font-body-line-height);
        color: var(--font-body-color);
      }
      ul, ol { margin: 0; padding-inline-start: 1.15rem; padding-left: 0; }
      .cv-entry-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 1rem;
      }
      .cv-entry-date { font-style: italic; white-space: nowrap; }
      .cv-inline-bold { font-weight: 700; }
      .cv-inline-italic { font-style: italic; }
      .cv-inline-underline { text-decoration: underline; }
      hr { border: none; border-top: 1px solid #9ca3af; margin: 0.75rem 0; }
    </style>
  </head>
  <body>
    <main class="cv-page">
${body}
    </main>
  </body>
</html>`
}

function renderHeaderHtml(cv: CvDocument): string {
  const contact = cv.header.contactItems
    .map((item) => stripInlineMarkup(item.text).trim())
    .filter(Boolean)
    .join(' - ')

  return `      <h1>${escapeHtml(stripInlineMarkup(cv.header.fullName))}</h1>
      <p class="cv-title">${formatInlineHtml(cv.header.title)}</p>
      ${contact ? `<p class="cv-contact">${escapeHtml(contact)}</p>` : ''}`
}

function renderSectionHtml(section: CvSection): string {
  const blocks = section.subSections.map((subSection) => renderSubSectionHtml(subSection)).join('\n')
  return `      <section>
        <h2>${escapeHtml(stripInlineMarkup(section.header))}</h2>
${blocks}
      </section>`
}

function renderSubSectionHtml(subSection: SubSection): string {
  switch (subSection.type) {
    case 'paragraph':
      return subSection.text.trim() ? `        <p>${formatInlineHtml(subSection.text)}</p>` : ''
    case 'header':
      return renderTitleDateHtml(subSection.text, subSection.date, 'sectionHeader')
    case 'line':
      return subSection.text.trim() ? `        <p>${formatInlineHtml(subSection.text)}</p>` : ''
    case 'separator':
      return '        <hr />'
    case 'bullets':
      return renderListHtml(subSection.items, false)
    case 'numbered':
      return renderListHtml(subSection.items, true)
    case 'entry': {
      const parts: string[] = []
      const titleRow = renderTitleDateHtml(subSection.title, subSection.date, 'entry')
      if (titleRow) {
        parts.push(titleRow)
      }
      if (subSection.context.trim()) {
        parts.push(`        <p>${formatInlineHtml(subSection.context)}</p>`)
      }
      const bullets = renderListHtml(subSection.bullets, false)
      if (bullets) {
        parts.push(bullets)
      }
      return parts.join('\n')
    }
  }
}

function renderTitleDateHtml(
  title: string,
  date: string,
  kind: 'sectionHeader' | 'entry',
): string {
  const titleHtml = formatInlineHtml(title).trim()
  const dateHtml = formatInlineHtml(date).trim()
  if (!titleHtml && !dateHtml) {
    return ''
  }

  const titleClass = kind === 'entry' ? 'cv-entry-title' : 'cv-block-header-title'
  const titleMarkup = titleHtml ? `<strong class="${titleClass}">${titleHtml}</strong>` : ''
  const dateMarkup = dateHtml ? `<em class="cv-entry-date">${dateHtml}</em>` : ''

  return `        <div class="cv-entry-head">
          ${titleMarkup}
          ${dateMarkup}
        </div>`
}

function renderListHtml(items: string[], numbered: boolean): string {
  const visibleItems = items.map((item) => item.trim()).filter(Boolean)
  if (visibleItems.length === 0) {
    return ''
  }

  const tag = numbered ? 'ol' : 'ul'
  const listItems = visibleItems.map((item) => `          <li>${formatInlineHtml(item)}</li>`).join('\n')
  return `        <${tag}>\n${listItems}\n        </${tag}>`
}

function formatInlineHtml(text: string): string {
  return parseInlineText(text)
    .map((segment) => {
      const escaped = escapeHtml(segment.text)
      if (!segment.bold && !segment.italic && !segment.underline) {
        return escaped
      }

      const classes = [
        segment.bold ? 'cv-inline-bold' : '',
        segment.italic ? 'cv-inline-italic' : '',
        segment.underline ? 'cv-inline-underline' : '',
      ]
        .filter(Boolean)
        .join(' ')

      return `<span class="${classes}">${escaped}</span>`
    })
    .join('')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
