// src/components/Reporting.tsx – Updated with Reminders integration

'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Contact, Job } from '@/lib/supabase'
import { getJobs } from '@/lib/jobs'
import { getReportingContacts, getReportingRecentInteractions } from '@/lib/reporting'
import { getContacts as fetchAllContacts } from '@/lib/contacts'
import { createClient as createSupabaseBrowserClient } from '@/lib/supabase-ssr/client'
import { BarChart3, Users, MessageCircle, Search, ArrowUpDown, ArrowUp, ArrowDown, Building, Briefcase, Calendar, Mail, Phone, Video, Linkedin, User, Network, Activity, MessageSquare, Bell } from 'lucide-react'
import dynamic from 'next/dynamic'
import { mapReportingContacts, mapReportingInteractions, computeContactStats, computeInteractionStats } from '@/lib/reportingData'
import { ContactWithJobs, InteractionWithContact, SortDirection, ContactSortField, InteractionSortField, ReportingSection } from '@/lib/types/reporting'
import ContactModal from './reporting/ReportingContactModal'
import InteractionModal from './reporting/InteractionModal'
import StatsCard from './reporting/StatsCard'

const RemindersManagement = dynamic(
  () => import('./RemindersManagement'),
  { ssr: false }
)

const ChartsSection = dynamic(
  () => import('./charts/ChartsSection'),
  { ssr: false }
)

const NO_CONTACTS: ContactWithJobs[] = []
const NO_INTERACTIONS: InteractionWithContact[] = []
const NO_JOBS: Job[] = []
const NO_CHART_CONTACTS: Contact[] = []

async function loadReportingData() {
  const { data: { user } } = await createSupabaseBrowserClient().auth.getUser()
  if (!user) {
    return { contacts: NO_CONTACTS, interactions: NO_INTERACTIONS, jobs: NO_JOBS, contactsForCharts: NO_CHART_CONTACTS }
  }
  const [contactRows, interactionRows, jobs, contactsForCharts] = await Promise.all([
    getReportingContacts({ userId: user.id, sort: 'last_interaction', dir: 'desc', limit: 10000, offset: 0 }),
    getReportingRecentInteractions({ userId: user.id, limit: 500 }),
    getJobs(),
    fetchAllContacts(),
  ])
  return {
    contacts: mapReportingContacts(contactRows, user.id),
    interactions: mapReportingInteractions(interactionRows, user.id),
    jobs,
    contactsForCharts,
  }
}

/* ------------------------------- Main component ----------------------------- */

export default function Reporting() {
  // One query for the whole page. staleTime 0: cached data shows at once on a revisit
  // and is refetched in the background, so numbers edited elsewhere stay current.
  const { data, isLoading: loading } = useQuery({
    queryKey: ['reporting'],
    queryFn: loadReportingData,
  })
  const contacts = data?.contacts ?? NO_CONTACTS
  const interactions = data?.interactions ?? NO_INTERACTIONS
  const jobs = data?.jobs ?? NO_JOBS
  const contactsForCharts = data?.contactsForCharts ?? NO_CHART_CONTACTS
  // Updated to include reminders in the active section type
  const [activeSection, setActiveSection] = useState<ReportingSection>('overview')

  // Search and filter states
  const [contactSearch, setContactSearch] = useState('')
  const [interactionSearch, setInteractionSearch] = useState('')

  // Sort states
  const [contactSort, setContactSort] =
    useState<{ field: ContactSortField; direction: SortDirection }>({
      field: 'name',
      direction: 'asc'
    })
  const [interactionSort, setInteractionSort] =
    useState<{ field: InteractionSortField; direction: SortDirection }>({
      field: 'date',
      direction: 'desc'
    })

  // Modal states
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [selectedInteraction, setSelectedInteraction] =
    useState<InteractionWithContact | null>(null)

  const contactStats = useMemo(() => (data ? computeContactStats(contacts) : null), [data, contacts])
  const interactionStats = useMemo(
    () => (data ? computeInteractionStats(interactions) : null), [data, interactions])

  /* ---------------------- Filtering/sorting (unchanged) --------------------- */

  const filteredAndSortedContacts = useMemo(() => {
    let filtered = [...contacts]
    if (contactSearch.trim()) {
      const search = contactSearch.toLowerCase()
      filtered = filtered.filter(contact =>
        contact.name.toLowerCase().includes(search) ||
        (contact.company && contact.company.toLowerCase().includes(search)) ||
        (contact.job_title && contact.job_title.toLowerCase().includes(search)) ||
        (contact.mutual_connections && contact.mutual_connections.some(conn =>
          conn.toLowerCase().includes(search)
        ))
      )
    }
    if (contactSort.field && contactSort.direction) {
      filtered.sort((a, b) => {
        let aValue: string | number | Date
        let bValue: string | number | Date
        switch (contactSort.field) {
          case 'name':
            aValue = a.name.toLowerCase(); bValue = b.name.toLowerCase(); break
          case 'company':
            aValue = (a.company || '').toLowerCase(); bValue = (b.company || '').toLowerCase(); break
          case 'job_title':
            aValue = (a.job_title || '').toLowerCase(); bValue = (b.job_title || '').toLowerCase(); break
          case 'mutual_connections_count':
            aValue = a.mutual_connections?.length || 0; bValue = b.mutual_connections?.length || 0; break
          case 'linkedJobsCount':
            aValue = a.linkedJobsCount || 0; bValue = b.linkedJobsCount || 0; break
          case 'lastInteraction':
            aValue = a.lastInteractionDate ? new Date(a.lastInteractionDate) : new Date(0)
            bValue = b.lastInteractionDate ? new Date(b.lastInteractionDate) : new Date(0)
            break
          default: return 0
        }
        if (aValue < bValue) return contactSort.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return contactSort.direction === 'asc' ? 1 : -1
        return 0
      })
    }
    return filtered
  }, [contacts, contactSearch, contactSort])

  const filteredAndSortedInteractions = useMemo(() => {
    let filtered = [...interactions]
    if (interactionSearch.trim()) {
      const search = interactionSearch.toLowerCase()
      filtered = filtered.filter(interaction =>
        (interaction.contact?.name || '').toLowerCase().includes(search) ||
        interaction.type.toLowerCase().includes(search) ||
        interaction.summary.toLowerCase().includes(search) ||
        (interaction.notes && interaction.notes.toLowerCase().includes(search))
      )
    }
    if (interactionSort.field && interactionSort.direction) {
      filtered.sort((a, b) => {
        let aValue: string | number | Date
        let bValue: string | number | Date
        switch (interactionSort.field) {
          case 'date': aValue = new Date(a.date); bValue = new Date(b.date); break
          case 'contact_name':
            aValue = (a.contact?.name || '').toLowerCase(); bValue = (b.contact?.name || '').toLowerCase(); break
          case 'type': aValue = a.type.toLowerCase(); bValue = b.type.toLowerCase(); break
          case 'summary': aValue = a.summary.toLowerCase(); bValue = b.summary.toLowerCase(); break
          default: return 0
        }
        if (aValue < bValue) return interactionSort.direction === 'asc' ? -1 : 1
        if (aValue > bValue) return interactionSort.direction === 'asc' ? 1 : -1
        return 0
      })
    }
    return filtered
  }, [interactions, interactionSearch, interactionSort])

  const handleContactSort = (field: ContactSortField) => {
    setContactSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }
  const handleInteractionSort = (field: InteractionSortField) => {
    setInteractionSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }
  const getSortIcon = (field: string, currentSort: { field: string; direction: SortDirection }) => {
    if (currentSort.field !== field) return <ArrowUpDown className="w-4 h-4" />
    return currentSort.direction === 'asc' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />
  }
  const getInteractionIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="w-4 h-4" />
      case 'phone': return <Phone className="w-4 h-4" />
      case 'video_call': return <Video className="w-4 h-4" />
      case 'linkedin': return <Linkedin className="w-4 h-4" />
      case 'meeting': return <Calendar className="w-4 h-4" />
      default: return <MessageCircle className="w-4 h-4" />
    }
  }
  const getInteractionTypeColor = (type: string) => {
    switch (type) {
      case 'email': return 'bg-blue-100 text-blue-700'
      case 'phone': return 'bg-green-100 text-green-700'
      case 'video_call': return 'bg-purple-100 text-purple-700'
      case 'linkedin': return 'bg-blue-100 text-blue-800'
      case 'meeting': return 'bg-orange-100 text-orange-700'
      default: return 'bg-slate-100 text-slate-700'
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="w-8 h-8 bg-slate-200 rounded-lg"></div>
                <div className="w-16 h-6 bg-slate-200 rounded"></div>
              </div>
              <div className="space-y-2">
                <div className="w-12 h-8 bg-slate-200 rounded"></div>
                <div className="w-20 h-4 bg-slate-200 rounded"></div>
                <div className="w-16 h-3 bg-slate-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  /* ----------------------------------- UI ---------------------------------- */
  return (
    <>
      <div className="space-y-4 animate-fade-in">
        {/* Updated Section navigation to include reminders */}
        <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm">
          <div className="grid grid-cols-4 divide-x divide-slate-200/60">
            <button
              onClick={() => setActiveSection('overview')}
              className={`p-3 text-center transition-all duration-200 relative ${
                activeSection === 'overview'
                  ? 'bg-white/80 text-purple-700 font-medium'
                  : 'text-slate-600 hover:bg-white/40'
              } ${activeSection === 'overview' ? 'rounded-l-xl' : ''}`}
            >
              {activeSection === 'overview' && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-purple-500 via-violet-500 to-purple-500 rounded-full" />
              )}
              <div className="flex items-center justify-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm">Overview</span>
                <span className="hidden sm:inline text-xs text-slate-500">
                  ({contactStats?.totalContacts || 0} contacts, {interactionStats?.totalInteractions || 0} interactions)
                </span>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('contacts')}
              className={`p-3 text-center transition-all duration-200 relative ${
                activeSection === 'contacts'
                  ? 'bg-white/80 text-blue-700 font-medium'
                  : 'text-slate-600 hover:bg-white/40'
              }`}
            >
              {activeSection === 'contacts' && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-blue-500 via-sky-500 to-blue-500 rounded-full" />
              )}
              <div className="flex items-center justify-center space-x-2">
                <Users className="w-4 h-4" />
                <span className="text-sm">Contacts</span>
                <span className="hidden sm:inline text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
                  {filteredAndSortedContacts.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('interactions')}
              className={`p-3 text-center transition-all duration-200 relative ${
                activeSection === 'interactions'
                  ? 'bg-white/80 text-green-700 font-medium'
                  : 'text-slate-600 hover:bg-white/40'
              }`}
            >
              {activeSection === 'interactions' && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-500 rounded-full" />
              )}
              <div className="flex items-center justify-center space-x-2">
                <MessageCircle className="w-4 h-4" />
                <span className="text-sm">Interactions</span>
                <span className="hidden sm:inline text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">
                  {filteredAndSortedInteractions.length}
                </span>
              </div>
            </button>

            {/* New Reminders tab */}
            <button
              onClick={() => setActiveSection('reminders')}
              className={`p-3 text-center transition-all duration-200 relative ${
                activeSection === 'reminders'
                  ? 'bg-white/80 text-purple-700 font-medium'
                  : 'text-slate-600 hover:bg-white/40'
              } ${activeSection === 'reminders' ? 'rounded-r-xl' : ''}`}
            >
              {activeSection === 'reminders' && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-purple-500 via-violet-500 to-purple-500 rounded-full" />
              )}
              <div className="flex items-center justify-center space-x-2">
                <Bell className="w-4 h-4" />
                <span className="text-sm">Reminders</span>
                <span className="hidden sm:inline text-xs text-slate-500">
                  Email follow-ups
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Overview */}
        {activeSection === 'overview' && (
          <div className="space-y-4">
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatsCard
                title="Total Contacts"
                value={contactStats?.totalContacts || 0}
                subtitle="Professional network"
                icon={Users}
                color="from-blue-500 to-blue-600"
              />
              <StatsCard
                title="Jobs with Linked Contacts"
                value={contactStats?.withJobs || 0}
                subtitle={`${((contactStats?.withJobs || 0) / Math.max(contactStats?.totalContacts || 1, 1) * 100).toFixed(0)}% of jobs`}
                icon={Briefcase}
                color="from-green-500 to-green-600"
              />
              <StatsCard
                title="This Month"
                value={interactionStats?.thisMonth || 0}
                subtitle="Interactions"
                icon={Activity}
                trend={
                  interactionStats?.lastMonth && interactionStats.lastMonth > 0
                    ? {
                        value: Math.round(((interactionStats.thisMonth - interactionStats.lastMonth) / interactionStats.lastMonth) * 100),
                        isPositive: (interactionStats?.thisMonth || 0) >= (interactionStats?.lastMonth || 0)
                      }
                    : undefined
                }
                color="from-purple-500 to-purple-600"
              />
              <StatsCard
                title="Contacts with Mutual Connections"
                value={contactStats?.withMutualConnections || 0}
                subtitle={`${((contactStats?.withMutualConnections || 0) / Math.max(contactStats?.totalContacts || 1, 1) * 100).toFixed(0)}% of contacts`}
                icon={Network}
                color="from-orange-500 to-orange-600"
              />
            </div>

            {/* Progress Charts */}
            <ChartsSection
              interactions={interactions}
              jobs={jobs}
              contacts={contactsForCharts}
              isLoading={loading}
            />

            {/* Dashboard grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Recent Activity */}
              <div className="lg:col-span-2 bg-white/60 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm">
                <div className="p-4 border-b border-slate-200/60">
                  <h3 className="font-semibold text-slate-800 flex items-center space-x-2">
                    <Activity className="w-4 h-4" />
                    <span>Recent Activity</span>
                  </h3>
                </div>
                <div className="p-2">
                  <div className="space-y-1">
                    {interactionStats?.recentActivity.slice(0, 6).map((interaction) => (
                      <div
                        key={interaction.id}
                        onClick={() => setSelectedInteraction(interaction)}
                        className="p-3 rounded-lg hover:bg-slate-50/80 cursor-pointer transition-all duration-200 group hover:shadow-md hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center ${getInteractionTypeColor(interaction.type)}`}
                            >
                              {getInteractionIcon(interaction.type)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                                  {interaction.contact?.name || 'Unknown'}
                                </span>
                                <span className="text-xs text-slate-500">•</span>
                                <span
                                  className={`text-xs px-2 py-1 rounded-full font-medium ${getInteractionTypeColor(
                                    interaction.type
                                  )}`}
                                >
                                  {interaction.type.replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 truncate mt-0.5">{interaction.summary}</p>
                            </div>
                          </div>
                          <div className="text-xs text-slate-500 text-right">
                            <div>
                              {new Date(interaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!interactionStats?.recentActivity || interactionStats.recentActivity.length === 0) && (
                      <div className="p-8 text-center text-slate-500">
                        <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p>No recent activity</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right column: Top Companies + Interaction Types */}
              <div className="space-y-4">
                {/* Top Companies */}
                <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm p-4">
                  <h3 className="font-semibold text-slate-800 mb-3 flex items-center space-x-2">
                    <Building className="w-4 h-4" />
                    <span>Top Companies</span>
                  </h3>
                  <div className="space-y-2">
                    {(contactStats?.topCompanies || []).map((item) => (
                      <div key={item.company} className="flex items-center justify-between">
                        <span className="text-sm text-slate-700 truncate">{item.company}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.max((item.count / Math.max(contactStats?.totalContacts || 1, 1)) * 100, 5)}%`
                              }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-600 w-6 text-right">{item.count}</span>
                        </div>
                      </div>
                    ))}
                    {(contactStats?.topCompanies?.length ?? 0) === 0 && (
                      <div className="text-sm text-slate-500 text-center py-4">
                        <Building className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                        <p>No company data yet</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Interaction Types */}
                <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm p-4">
                  <h3 className="font-semibold text-slate-800 mb-3 flex items-center space-x-2">
                    <MessageSquare className="w-4 h-4" />
                    <span>Interaction Types</span>
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(interactionStats?.byType || {})
                      .sort(([, a], [, b]) => (b as number) - (a as number))
                      .map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {getInteractionIcon(type)}
                            <span className="text-sm text-slate-700 capitalize">{type.replace('_', ' ')}</span>
                          </div>
                          <span className="text-sm font-medium text-slate-600">{count as number}</span>
                        </div>
                      ))}
                    {Object.keys(interactionStats?.byType || {}).length === 0 && (
                      <div className="text-sm text-slate-500 text-center py-4">
                        <MessageSquare className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                        <p>No interactions yet</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contacts Section */}
        {activeSection === 'contacts' && (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search contacts by name, company, title, or mutual connections..."
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white/70 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 text-sm"
              />
            </div>

            {/* Table */}
            <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50/80 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleContactSort('name')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Name</span>
                          {getSortIcon('name', contactSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleContactSort('company')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Title • Company</span>
                          {getSortIcon('company', contactSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleContactSort('linkedJobsCount')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Linked jobs</span>
                          {getSortIcon('linkedJobsCount', contactSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleContactSort('lastInteraction')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Last interaction</span>
                          {getSortIcon('lastInteraction', contactSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleContactSort('mutual_connections_count')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Mutual connections</span>
                          {getSortIcon('mutual_connections_count', contactSort)}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredAndSortedContacts.map((contact) => (
                      <tr
                        key={contact.id}
                        className="hover:bg-slate-50/50 cursor-pointer transition-all duration-200 group relative"
                        onClick={() => setSelectedContact(contact)}
                      >
                        <td className="px-4 py-3 relative">
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-500 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-r" />
                          <div className="text-sm">
                            <div className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                              {contact.name || '—'}
                            </div>
                            <div className="text-xs text-slate-500">
                              {contact.email || ''}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-900">
                            {contact.job_title && <span>{contact.job_title}</span>}
                            {contact.job_title && contact.company && <span> • </span>}
                            {contact.company && <span className="text-slate-700">{contact.company}</span>}
                            {!contact.job_title && !contact.company && <span>—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-900">{contact.linkedJobsCount ?? 0}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-900">
                            {contact.lastInteractionDate
                              ? new Date(contact.lastInteractionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                              : '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-900">
                            {contact.mutual_connections_count ?? contact.mutual_connections?.length ?? 0}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredAndSortedContacts.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  {contactSearch ? 'No contacts match your search.' : 'No contacts found.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Interactions Section */}
        {activeSection === 'interactions' && (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search interactions by contact, type, or summary..."
                value={interactionSearch}
                onChange={(e) => setInteractionSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white/70 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 text-sm"
              />
            </div>

            {/* Table */}
            <div className="bg-white/70 backdrop-blur-sm rounded-xl border border-slate-200/60 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50/80 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleInteractionSort('date')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Date</span>
                          {getSortIcon('date', interactionSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleInteractionSort('contact_name')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Contact</span>
                          {getSortIcon('contact_name', interactionSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleInteractionSort('type')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Type</span>
                          {getSortIcon('type', interactionSort)}
                        </button>
                      </th>
                      <th className="px-4 py-3 text-left">
                        <button
                          onClick={() => handleInteractionSort('summary')}
                          className="flex items-center space-x-2 font-semibold text-slate-700 hover:text-slate-900 transition-colors text-sm"
                        >
                          <span>Summary</span>
                          {getSortIcon('summary', interactionSort)}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredAndSortedInteractions.map((interaction) => (
                      <tr
                        key={interaction.id}
                        className="hover:bg-slate-50/50 cursor-pointer transition-all duration-200 group relative"
                        onClick={() => setSelectedInteraction(interaction)}
                      >
                        <td className="px-4 py-3 relative">
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500 to-green-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-r" />
                          <div className="text-sm">
                            <div className="font-medium text-slate-900">
                              {new Date(interaction.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                            <div className="text-xs text-slate-500">
                              {new Date(interaction.date).toLocaleDateString('en-US', {
                                weekday: 'short'
                              })}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                              <User className="w-3.5 h-3.5 text-white" />
                            </div>
                            <div className="font-medium text-slate-900 hover:text-blue-600 transition-colors text-sm truncate">
                              {interaction.contact?.name || 'Unknown Contact'}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getInteractionTypeColor(interaction.type)}`}>
                            {getInteractionIcon(interaction.type)}
                            <span className="capitalize">
                              {interaction.type.replace('_', ' ')}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-slate-900 max-w-md truncate">
                            {interaction.summary}
                          </div>
                          {interaction.notes && (
                            <div className="text-xs text-slate-500 truncate mt-0.5">
                              {interaction.notes}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredAndSortedInteractions.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  {interactionSearch ? 'No interactions match your search.' : 'No interactions found.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* New Reminders Section */}
        {activeSection === 'reminders' && (
          <RemindersManagement />
        )}
      </div>

      {/* Modals */}
      {selectedContact && (
        <ContactModal contact={selectedContact} onClose={() => setSelectedContact(null)} />
      )}
      {selectedInteraction && (
        <InteractionModal interaction={selectedInteraction} onClose={() => setSelectedInteraction(null)} />
      )}
    </>
  )
}