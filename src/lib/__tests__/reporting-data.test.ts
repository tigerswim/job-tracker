import { describe, it, expect } from 'vitest'
import {
  mapReportingContacts,
  mapReportingInteractions,
  computeContactStats,
  computeInteractionStats,
} from '../reportingData'
import type { ReportingContactRow, RecentInteractionRow } from '../reporting'

function contactRow(over: Partial<ReportingContactRow>): ReportingContactRow {
  return {
    contact_id: 'c', name: 'Name', company: null, job_title: null, linked_jobs_count: 0,
    last_interaction_date: null, interaction_count: 0, mutual_connections_count: 0,
    mutual_connections: null, email: null, phone: null, linkedin_url: null, notes: null,
    ...over,
  }
}

function interactionRow(over: Partial<RecentInteractionRow>): RecentInteractionRow {
  return {
    interaction_id: 'i', date: '2026-05-01', type: 'email', summary: null, notes: null,
    contact_id: 'c', contact_name: null, ...over,
  }
}

describe('mapReportingContacts', () => {
  it('turns nulls into undefined/empty and keeps the counts', () => {
    const [c] = mapReportingContacts([contactRow({ name: null, company: 'Acme', linked_jobs_count: 2 })], 'u1')
    expect(c).toMatchObject({ id: 'c', name: '', company: 'Acme', email: undefined, user_id: 'u1',
      linkedJobsCount: 2, mutual_connections: [], mutual_connections_count: 0 })
  })
})

describe('mapReportingInteractions', () => {
  it('sorts newest first and labels unnamed contacts', () => {
    const out = mapReportingInteractions([
      interactionRow({ interaction_id: 'old', date: '2026-01-01' }),
      interactionRow({ interaction_id: 'new', date: '2026-03-01', contact_name: 'Pat' }),
    ], 'u1')
    expect(out.map((i) => i.id)).toEqual(['new', 'old'])
    expect(out[0].contact?.name).toBe('Pat')
    expect(out[1].contact?.name).toBe('Unknown Contact')
  })
})

describe('computeContactStats', () => {
  it('counts jobs, mutual connections and top companies, ignoring blank companies', () => {
    const contacts = mapReportingContacts([
      contactRow({ contact_id: 'a', company: 'Acme', linked_jobs_count: 1, last_interaction_date: '2026-02-01' }),
      contactRow({ contact_id: 'b', company: 'Acme', mutual_connections_count: 3, last_interaction_date: '2026-04-01' }),
      contactRow({ contact_id: 'c', company: '  ' }),
      contactRow({ contact_id: 'd', company: 'Beta' }),
    ], 'u1')
    const s = computeContactStats(contacts)
    expect(s.totalContacts).toBe(4)
    expect(s.withJobs).toBe(1)
    expect(s.withMutualConnections).toBe(1)
    expect(s.topCompanies).toEqual([{ company: 'Acme', count: 2 }, { company: 'Beta', count: 1 }])
    expect(s.recentContacts.map((c) => c.id)).toEqual(['b', 'a'])
  })
})

describe('computeInteractionStats', () => {
  it('splits this month from last month and counts by type', () => {
    const now = new Date(2026, 4, 17) // May 17 2026
    const interactions = mapReportingInteractions([
      interactionRow({ interaction_id: '1', date: '2026-05-10T12:00:00', type: 'email' }),
      interactionRow({ interaction_id: '2', date: '2026-04-20T12:00:00', type: 'phone' }),
      interactionRow({ interaction_id: '3', date: '2026-04-02T12:00:00', type: 'email' }),
      interactionRow({ interaction_id: '4', date: '2026-02-02T12:00:00', type: 'meeting' }),
    ], 'u1')
    const s = computeInteractionStats(interactions, now)
    expect(s.totalInteractions).toBe(4)
    expect(s.thisMonth).toBe(1)
    expect(s.lastMonth).toBe(2)
    expect(s.byType).toEqual({ email: 2, phone: 1, meeting: 1 })
    expect(s.recentActivity.map((i) => i.id)).toEqual(['1', '2', '3', '4'])
  })

  it('keeps at most 8 recent items', () => {
    const rows = Array.from({ length: 12 }, (_, n) =>
      interactionRow({ interaction_id: String(n), date: `2026-03-${String(n + 1).padStart(2, '0')}` }))
    expect(computeInteractionStats(mapReportingInteractions(rows, 'u1')).recentActivity).toHaveLength(8)
  })
})
