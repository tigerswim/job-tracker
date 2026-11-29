import DOMPurify from 'dompurify'

// Job descriptions come from scraped postings, so whoever wrote the posting
// controls this HTML. Never pass it to dangerouslySetInnerHTML without this.
//
// Some descriptions arrive entity-encoded (`&lt;p&gt;`), so we decode first,
// then sanitize: decoding after sanitizing would turn escaped text back into
// live markup.

const ALLOWED_TAGS = [
  'p', 'br', 'div', 'span', 'ul', 'ol', 'li',
  'strong', 'b', 'em', 'i', 'u', 'h1', 'h2', 'h3', 'h4', 'a',
]

let hookInstalled = false

function decodeEntities(text: string): string {
  // A <textarea>'s content is RCDATA: entities decode, but no tags are parsed or run.
  const ta = document.createElement('textarea')
  ta.innerHTML = text
  return ta.value
}

export function toSafeHtml(text: string | null | undefined): string {
  if (!text) return ''
  // No DOM (server render): render nothing rather than unsanitized HTML.
  if (typeof window === 'undefined' || !DOMPurify.isSupported) return ''

  if (!hookInstalled) {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A') {
        node.setAttribute('target', '_blank')
        node.setAttribute('rel', 'noopener noreferrer')
      }
    })
    hookInstalled = true
  }

  return DOMPurify.sanitize(decodeEntities(text), {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ['href'],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
  })
}
