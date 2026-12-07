import { describe, it, expect } from 'vitest'
import { parseInteractionDate, formatInteractionDate } from '../interaction-date'

describe('parseInteractionDate', () => {
  it('parses a date-only string (legacy `date` column format)', () => {
    const d = parseInteractionDate('2026-05-17')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(4) // May (0-indexed)
    expect(d.getDate()).toBe(17)
    expect(isNaN(d.getTime())).toBe(false)
  })

  // Regression: timestamptz widening (migration 0001) made the API return
  // full ISO timestamps; the old split('-') produced NaN → "Invalid Date".
  it('parses a full ISO timestamp (timestamptz column format)', () => {
    const d = parseInteractionDate('2026-05-17T00:00:00+00:00')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(4)
    expect(d.getDate()).toBe(17)
    expect(isNaN(d.getTime())).toBe(false)
  })

  it('never yields an Invalid Date for either format', () => {
    expect(isNaN(parseInteractionDate('2026-01-01').getTime())).toBe(false)
    expect(isNaN(parseInteractionDate('2026-12-31T23:59:59.999+00:00').getTime())).toBe(false)
  })
})

describe('formatInteractionDate', () => {
  const today = new Date(2026, 4, 17, 15, 0) // Sun May 17 2026, 3pm local

  it('labels today and yesterday', () => {
    expect(formatInteractionDate('2026-05-17', today)).toBe('Today')
    expect(formatInteractionDate('2026-05-16T00:00:00+00:00', today)).toBe('Yesterday')
  })

  it('uses the weekday within the last week', () => {
    expect(formatInteractionDate('2026-05-13', today)).toBe('Wednesday')
  })

  it('uses month and day earlier this year', () => {
    expect(formatInteractionDate('2026-03-04', today)).toBe('Mar 4')
  })

  it('adds the year for prior years', () => {
    expect(formatInteractionDate('2025-03-04', today)).toBe('Mar 4, 2025')
  })
})
