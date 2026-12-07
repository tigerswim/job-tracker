import { describe, it, expect } from 'vitest'
import { parseDate, combineDate, getMonthOptions, getYearOptions } from '../partialDate'

describe('partial dates', () => {
  it('parses full and partial values', () => {
    expect(parseDate('2020-04')).toEqual({ year: '2020', month: '04' })
    expect(parseDate('2020-')).toEqual({ year: '2020', month: '' })
    expect(parseDate('-04')).toEqual({ year: '', month: '04' })
    expect(parseDate('')).toEqual({ year: '', month: '' })
    expect(parseDate(null)).toEqual({ year: '', month: '' })
    expect(parseDate('2020')).toEqual({ year: '', month: '' })
  })

  it('combines with zero-padding and keeps partial values', () => {
    expect(combineDate('4', '2020')).toBe('2020-04')
    expect(combineDate('', '2020')).toBe('2020-')
    expect(combineDate('11', '')).toBe('-11')
    expect(combineDate('', '')).toBe('')
  })

  it('round-trips every partial form', () => {
    for (const v of ['2020-04', '2020-', '-04']) {
      const { month, year } = parseDate(v)
      expect(combineDate(month, year)).toBe(v)
    }
  })

  it('offers 12 months and years from next year back to 1970', () => {
    expect(getMonthOptions()).toHaveLength(12)
    const years = getYearOptions()
    expect(years[0].value).toBe(String(new Date().getFullYear() + 1))
    expect(years[years.length - 1].value).toBe('1970')
  })
})
