import { renderInlineText } from '../lib/inlineTextFormat'

interface InlineFormattedTextProps {
  text: string
}

export function InlineFormattedText({ text }: InlineFormattedTextProps) {
  return <>{renderInlineText(text)}</>
}
