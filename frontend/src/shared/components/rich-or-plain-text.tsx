import { useMemo } from "react"
import DOMPurify from "dompurify"
import { cn } from "@/lib/utils"

// Matches an opening or closing HTML tag, which marks the text as stored HTML rather than plain text.
const HTML_TAG_PATTERN = /<\/?[a-z][a-z0-9]*(\s[^>]*)?>/i

// Spacing and list styles for sanitized HTML, since Tailwind's preflight resets them.
const HTML_CLASSES =
  "break-words [&_a]:break-all [&_a]:text-primary [&_a]:underline [&_li]:ml-4 [&_ol]:list-decimal [&_ol]:my-3 [&_p]:my-3 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:my-3"

/**
 * Renders a description that may be stored as HTML or as plain text, sanitizing HTML and keeping line breaks of plain text.
 *
 * @param text the stored description
 * @param className extra classes for the wrapper
 */
export function RichOrPlainText({ text, className }: { text: string; className?: string }) {
  const isHtml = HTML_TAG_PATTERN.test(text)
  const sanitized = useMemo(() => (isHtml ? DOMPurify.sanitize(text) : ""), [isHtml, text])

  if (isHtml) {
    return <div className={cn(HTML_CLASSES, className)} dangerouslySetInnerHTML={{ __html: sanitized }} />
  }
  return <p className={cn("break-words whitespace-pre-wrap", className)}>{text}</p>
}
