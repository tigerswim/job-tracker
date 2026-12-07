// src/lib/reportingData.ts — shape the reporting RPC rows and derive the overview stats.
// Pure functions (no I/O) so the Reporting page's numbers can be unit-tested.
import { Contact, Interaction } from '@/lib/supabase'
import { ReportingContactRow, RecentInteractionRow } from '@/lib/reporting'
import type {
  ContactWithJobs,
  InteractionWithContact,
  ContactStats,
  InteractionStats,
} from '@/lib/types/reporting'

export function mapReportingContacts(rows: ReportingContactRow[], userId: string): ContactWithJobs[] {
  return rows.map((r) => ({
    id: r.contact_id,
    name: r.name ?? '',
    company: r.company ?? undefined,
    job_title: r.job_title ?? undefined,
    email: r.email ?? undefined,
    phone: r.phone ?? undefined,
    linkedin_url: r.linkedin_url ?? undefined,
    notes: r.notes ?? undefined,
    experience: [],
    education: [],
    mutual_connections: r.mutual_connections ?? [],
    user_id: userId,
    created_at: '',
    updated_at: '',
    linkedJobsCount: r.linked_jobs_count,
    lastInteractionDate: r.last_interaction_date ?? undefined,
    interactionCount: r.interaction_count,
    mutual_connections_count: r.mutual_connections_count || 0,
  }))
}

/** Newest first. */
export function mapReportingInteractions(rows: RecentInteractionRow[], userId: string): InteractionWithContact[] {
  return rows
    .map((r) => ({
      id: r.interaction_id,
      contact_id: r.contact_id,
      type: r.type as Interaction['type'],
      date: r.date,
      summary: r.summary ?? '',
      notes: r.notes ?? undefined,
      user_id: userId,
      created_at: '',
      updated_at: '',
      contact: {
        id: r.contact_id,
        name: r.contact_name ?? 'Unknown Contact',
        user_id: userId,
        created_at: '',
        updated_at: '',
        mutual_connections: [],
        experience: [],
        education: [],
      } as Contact,
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export function computeContactStats(contacts: ContactWithJobs[]): ContactStats {
  const companyCounts: Record<string, number> = {}
  for (const c of contacts) {
    if (c.company && c.company.trim()) companyCounts[c.company] = (companyCounts[c.company] || 0) + 1
  }
  const topCompanies = Object.entries(companyCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([company, count]) => ({ company, count }))

  return {
    totalContacts: contacts.length,
    withJobs: contacts.filter((c) => (c.linkedJobsCount || 0) > 0).length,
    withMutualConnections: contacts.filter((c) => (c.mutual_connections_count || 0) > 0).length,
    topCompanies,
    recentContacts: contacts
      .filter((c) => c.lastInteractionDate)
      .sort((a, b) => new Date(b.lastInteractionDate!).getTime() - new Date(a.lastInteractionDate!).getTime())
      .slice(0, 5),
  }
}

/** `interactions` must be newest first (as mapReportingInteractions returns them). */
export function computeInteractionStats(
  interactions: InteractionWithContact[],
  now: Date = new Date(),
): InteractionStats {
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  const byType: Record<string, number> = {}
  for (const i of interactions) byType[i.type] = (byType[i.type] || 0) + 1

  return {
    totalInteractions: interactions.length,
    thisMonth: interactions.filter((i) => new Date(i.date) >= thisMonthStart).length,
    lastMonth: interactions.filter((i) => {
      const d = new Date(i.date)
      return d >= lastMonthStart && d <= lastMonthEnd
    }).length,
    byType,
    recentActivity: interactions.slice(0, 8),
  }
}
