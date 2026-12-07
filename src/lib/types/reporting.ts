import { Contact, Interaction } from '@/lib/supabase'

export interface ContactWithJobs extends Contact {
  linkedJobsCount?: number
  lastInteractionDate?: string
  interactionCount?: number
  mutual_connections_count?: number
}

export interface InteractionWithContact extends Interaction {
  contact?: Contact
}

export interface InteractionStats {
  totalInteractions: number
  thisMonth: number
  lastMonth: number
  byType: { [key: string]: number }
  recentActivity: InteractionWithContact[]
}

export interface ContactStats {
  totalContacts: number
  withJobs: number
  withMutualConnections: number
  topCompanies: { company: string; count: number }[]
  recentContacts: ContactWithJobs[]
}

export type SortDirection = 'asc' | 'desc' | null
export type ContactSortField =
  | 'name'
  | 'company'
  | 'job_title'
  | 'mutual_connections_count'
  | 'linkedJobsCount'
  | 'lastInteraction'
export type InteractionSortField = 'date' | 'contact_name' | 'type' | 'summary'

export type ReportingSection = 'overview' | 'contacts' | 'interactions' | 'reminders'
