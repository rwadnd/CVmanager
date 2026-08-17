import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LineRuleType,
  Packer,
  Paragraph,
  PositionalTab,
  PositionalTabAlignment,
  PositionalTabLeader,
  PositionalTabRelativeTo,
  TextRun,
} from 'docx'
import { normalizeContactUrl } from './contactUrl'
import { base64ToUint8Array, collectUsedCustomFonts } from './customFonts'
import { blockSpacing } from './spacing'
import { getPageDimensions } from './pageSize'
import { styledDocxTextRuns } from './inlineTextFormat'
import {
  lineHeightToDocxLine,
  ptToDocxSize,
  ptToDocxSpacing,
} from './settingsStyle'
import { getDocxPageMargins, isRtl } from './textDirection'
import { saveBlob } from './saveFile'
import type { ContactItem, CvDocument, CvSection, SubSection } from '../types/cv'
import type { CustomFont } from '../types/fonts'
import type { CvSettings, TextStyle } from '../types/settings'
import type { IParagraphOptions, ISpacingProperties } from 'docx'

export function buildCvDocument(
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[] = [],
): Document {
  const { fonts, spacing, pageMargins, pageSize } = settings
  const rtl = isRtl(settings)
  const pageDimensions = getPageDimensions(pageSize ?? 'a4')
  const embeddedFonts = collectUsedCustomFonts(settings, customFonts)
  const docxMargins = getDocxPageMargins(pageMargins, rtl)

  const children: Paragraph[] = [
    paragraph(
      settings,
      {
        children: [
          textRun(cv.header.fullName, fonts.name, settings, { uppercase: !rtl }),
        ],
        spacing: docxLineSpacing(fonts.name, { after: spacing.nameAfter }),
      },
    ),
    paragraph(
      settings,
      {
        children: inlineRuns(cv.header.title, fonts.title, settings),
        spacing: docxLineSpacing(fonts.title, { after: spacing.titleAfter }),
      },
    ),
    paragraph(
      settings,
      {
        children: buildContactRuns(cv, fonts.contact, settings),
        spacing: docxLineSpacing(fonts.contact, { after: spacing.contactAfter }),
      },
    ),
  ]

  for (const section of cv.sections.filter((item) => item.enabled)) {
    children.push(...sectionToParagraphs(section, settings))
  }

  return new Document({
    fonts: embeddedFonts.map((font) => ({
      name: font.familyName,
      data: base64ToUint8Array(font.dataBase64) as unknown as Buffer,
    })),
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageDimensions.docxWidthTwips,
              height: pageDimensions.docxHeightTwips,
            },
            margin: docxMargins,
          },
        },
        children,
      },
    ],
  })
}

export async function exportCvToWord(
  cv: CvDocument,
  settings: CvSettings,
  customFonts: readonly CustomFont[],
  fileName: string,
): Promise<void> {
  const document = buildCvDocument(cv, settings, customFonts)
  const blob = await Packer.toBlob(document)
  await saveBlob(blob, fileName)
}

function paragraph(settings: CvSettings, options: IParagraphOptions): Paragraph {
  const rtl = isRtl(settings)
  if (!rtl) {
    return new Paragraph(options)
  }

  return new Paragraph({
    ...options,
    bidirectional: true,
  })
}

function docxLineSpacing(
  styleOrLineHeight: TextStyle | number,
  extras: { before?: number; after?: number } = {},
): ISpacingProperties {
  const lineHeight =
    typeof styleOrLineHeight === 'number' ? styleOrLineHeight : styleOrLineHeight.lineHeight

  return {
    ...(extras.before !== undefined ? { before: ptToDocxSpacing(extras.before) } : {}),
    ...(extras.after !== undefined ? { after: ptToDocxSpacing(extras.after) } : {}),
    line: lineHeightToDocxLine(lineHeight),
    lineRule: LineRuleType.AUTO,
  }
}

function textRun(
  text: string,
  style: TextStyle,
  settings: CvSettings,
  options?: { uppercase?: boolean },
): TextRun {
  return new TextRun({
    text: options?.uppercase ? text.toUpperCase() : text,
    font: style.fontFamily,
    size: ptToDocxSize(style.fontSize),
    bold: style.fontWeight === 'bold',
    italics: style.fontStyle === 'italic',
    color: style.color.replace('#', ''),
    rightToLeft: isRtl(settings),
  })
}

function buildContactRuns(
  cv: CvDocument,
  style: TextStyle,
  settings: CvSettings,
): (TextRun | ExternalHyperlink)[] {
  const items = cv.header.contactItems.filter((item) => item.text.trim().length > 0)
  const rtl = isRtl(settings)

  const runs: (TextRun | ExternalHyperlink)[] = []
  items.forEach((item, index) => {
    if (index > 0) {
      runs.push(
        new TextRun({
          text: ' - ',
          font: style.fontFamily,
          size: ptToDocxSize(style.fontSize),
          color: style.color.replace('#', ''),
          rightToLeft: rtl,
        }),
      )
    }
    runs.push(contactItemRun(item, style, settings))
  })
  return runs
}

function contactItemRun(
  item: ContactItem,
  style: TextStyle,
  settings: CvSettings,
): TextRun | ExternalHyperlink {
  const link = normalizeContactUrl(item.link)

  if (link) {
    return new ExternalHyperlink({
      children: styledDocxTextRuns(item.text, style, {
        runStyle: 'Hyperlink',
        rtl: isRtl(settings),
      }),
      link,
    })
  }

  const runs = inlineRuns(item.text, style, settings)
  return runs[0] ?? textRun(item.text, style, settings)
}

function inlineRuns(
  text: string,
  style: TextStyle,
  settings: CvSettings,
  options?: { uppercase?: boolean },
): TextRun[] {
  const rtl = isRtl(settings)
  return styledDocxTextRuns(text, style, {
    uppercase: options?.uppercase && !rtl,
    rtl,
  })
}

function sectionToParagraphs(section: CvSection, settings: CvSettings): Paragraph[] {
  const { fonts, spacing } = settings
  const borderColor = fonts.sectionHeader.color.replace('#', '')

  const paragraphs: Paragraph[] = [
    paragraph(settings, {
      children: inlineRuns(section.header, fonts.sectionHeader, settings, { uppercase: true }),
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: borderColor },
      },
      spacing: docxLineSpacing(fonts.sectionHeader, {
        before: spacing.sectionBefore,
        after: spacing.sectionAfter,
      }),
      keepNext: true,
    }),
  ]

  for (const subSection of section.subSections) {
    paragraphs.push(...subSectionToParagraphs(subSection, settings))
  }

  return paragraphs
}

function createTitleDateParagraph(
  settings: CvSettings,
  leftText: string,
  leftStyle: TextStyle,
  rightText: string,
  rightStyle: TextStyle,
  spacing: { before: number; after: number },
  keepNext = false,
): Paragraph {
  const rtl = isRtl(settings)
  const hasTitle = leftText.trim().length > 0
  const hasDate = rightText.trim().length > 0
  const lineHeight = Math.max(leftStyle.lineHeight, rightStyle.lineHeight)

  if (!hasTitle || !hasDate) {
    const style = hasTitle ? leftStyle : rightStyle
    const text = hasTitle ? leftText : rightText
    return paragraph(settings, {
      children: inlineRuns(text, style, settings),
      alignment: hasDate
        ? rtl
          ? AlignmentType.LEFT
          : AlignmentType.RIGHT
        : rtl
          ? AlignmentType.RIGHT
          : AlignmentType.LEFT,
      spacing: docxLineSpacing(lineHeight, spacing),
      keepNext,
    })
  }

  return paragraph(settings, {
    children: [
      ...inlineRuns(leftText, leftStyle, settings),
      new TextRun({
        children: [
          new PositionalTab({
            alignment: rtl ? PositionalTabAlignment.LEFT : PositionalTabAlignment.RIGHT,
            relativeTo: PositionalTabRelativeTo.MARGIN,
            leader: PositionalTabLeader.NONE,
          }),
        ],
        rightToLeft: false,
      }),
      ...inlineRuns(rightText, rightStyle, settings),
    ],
    spacing: docxLineSpacing(lineHeight, spacing),
    keepNext,
  })
}

function subSectionToParagraphs(subSection: SubSection, settings: CvSettings): Paragraph[] {
  const { fonts, spacing } = settings

  switch (subSection.type) {
    case 'paragraph': {
      if (!subSection.text.trim()) return []
      const paragraphSpacing = blockSpacing(spacing, 'paragraph')
      return [
        paragraph(settings, {
          children: inlineRuns(subSection.text, fonts.body, settings),
          spacing: docxLineSpacing(fonts.body, paragraphSpacing),
        }),
      ]
    }

    case 'header': {
      if (!subSection.text.trim() && !subSection.date.trim()) return []
      const headerSpacing = blockSpacing(spacing, 'header')
      return [
        createTitleDateParagraph(
          settings,
          subSection.text,
          fonts.sectionHeader,
          subSection.date,
          fonts.entryDate,
          headerSpacing,
          true,
        ),
      ]
    }

    case 'line': {
      if (!subSection.text.trim()) return []
      const lineSpacing = blockSpacing(spacing, 'line')
      return [
        paragraph(settings, {
          children: inlineRuns(subSection.text, fonts.body, settings),
          spacing: docxLineSpacing(fonts.body, lineSpacing),
        }),
      ]
    }

    case 'separator': {
      const separatorSpacing = blockSpacing(spacing, 'separator')
      return [
        paragraph(settings, {
          children: [new TextRun({ text: '', rightToLeft: isRtl(settings) })],
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: 4,
              color: fonts.sectionHeader.color.replace('#', ''),
            },
          },
          spacing: docxLineSpacing(fonts.body, separatorSpacing),
        }),
      ]
    }

    case 'bullets': {
      const items = subSection.items.filter((item) => item.trim())
      return items.map((item, index) => {
        const bulletSpacing = blockSpacing(spacing, 'bullet', {
          isFirstListItem: index === 0,
          isLastListItem: index === items.length - 1,
        })
        return paragraph(settings, {
          children: inlineRuns(item, fonts.listItem, settings),
          bullet: { level: 0 },
          spacing: docxLineSpacing(fonts.listItem, bulletSpacing),
        })
      })
    }

    case 'numbered': {
      const items = subSection.items.filter((item) => item.trim())
      const rtl = isRtl(settings)
      return items.map((item, index) => {
        const bulletSpacing = blockSpacing(spacing, 'bullet', {
          isFirstListItem: index === 0,
          isLastListItem: index === items.length - 1,
        })
        return paragraph(settings, {
          children: [
            new TextRun({
              text: `${index + 1}. `,
              font: fonts.listItem.fontFamily,
              size: ptToDocxSize(fonts.listItem.fontSize),
              bold: fonts.listItem.fontWeight === 'bold',
              italics: fonts.listItem.fontStyle === 'italic',
              color: fonts.listItem.color.replace('#', ''),
              rightToLeft: rtl,
            }),
            ...inlineRuns(item, fonts.listItem, settings),
          ],
          spacing: docxLineSpacing(fonts.listItem, bulletSpacing),
        })
      })
    }

    case 'entry': {
      const paragraphs: Paragraph[] = []

      if (subSection.title.trim() || subSection.date.trim()) {
        const headerSpacing = blockSpacing(spacing, 'header')
        paragraphs.push(
          createTitleDateParagraph(
            settings,
            subSection.title,
            fonts.entryTitle,
            subSection.date,
            fonts.entryDate,
            headerSpacing,
            true,
          ),
        )
      }

      if (subSection.context.trim()) {
        const contextSpacing = blockSpacing(spacing, 'context')
        paragraphs.push(
          paragraph(settings, {
            children: inlineRuns(subSection.context, fonts.entryContext, settings),
            spacing: docxLineSpacing(fonts.entryContext, contextSpacing),
          }),
        )
      }

      paragraphs.push(
        ...subSection.bullets
          .filter((item) => item.trim())
          .map((item, index, visibleBullets) => {
            const bulletSpacing = blockSpacing(spacing, 'bullet', {
              isFirstListItem: paragraphs.length === 0 && index === 0,
              isLastListItem: index === visibleBullets.length - 1,
            })
            return paragraph(settings, {
              children: inlineRuns(item, fonts.listItem, settings),
              bullet: { level: 0 },
              spacing: docxLineSpacing(fonts.listItem, bulletSpacing),
            })
          }),
      )

      return paragraphs
    }
  }
}
