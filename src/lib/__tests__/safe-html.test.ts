// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { toSafeHtml } from '../safe-html'

describe('toSafeHtml (job descriptions scraped from postings)', () => {
  it('keeps the formatting tags job descriptions use', () => {
    const html = '<p>Lead <strong>growth</strong></p><ul><li><em>B2B</em></li></ul><br>'
    expect(toSafeHtml(html)).toBe(html)
  })

  it('strips event-handler attributes', () => {
    const out = toSafeHtml('<img src=x onerror="alert(1)"><p onclick="x()">hi</p>')
    expect(out).not.toMatch(/onerror|onclick|alert/)
    expect(out).toContain('<p>hi</p>')
  })

  it('removes script, iframe, style, form and svg', () => {
    const out = toSafeHtml(
      '<script>alert(1)</script><iframe src="https://evil"></iframe><style>*{}</style>' +
        '<form action="https://evil"><input></form><svg onload="alert(1)"></svg>ok',
    )
    expect(out).toBe('ok')
  })

  it('neutralizes entity-encoded payloads instead of making them live', () => {
    const out = toSafeHtml('&lt;img src=x onerror=alert(1)&gt;&lt;p&gt;text&lt;/p&gt;')
    expect(out).not.toMatch(/onerror|alert/)
    expect(out).toContain('<p>text</p>')
  })

  it('drops javascript: links but keeps https links, opened safely', () => {
    expect(toSafeHtml('<a href="javascript:alert(1)">x</a>')).not.toMatch(/javascript/i)
    const out = toSafeHtml('<a href="https://example.com/jobs">apply</a>')
    expect(out).toContain('href="https://example.com/jobs"')
    expect(out).toContain('rel="noopener noreferrer"')
    expect(out).toContain('target="_blank"')
  })

  it('returns empty string for empty input', () => {
    expect(toSafeHtml('')).toBe('')
    expect(toSafeHtml(null)).toBe('')
  })
})
