// src/components/JobList.tsx - V2 Aesthetic
'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Job, Contact } from '@/lib/supabase'
import { fetchJobsWithContacts, deleteJob, JobWithContacts, clearJobsCache } from '@/lib/jobs'
import { Plus, Search, X } from 'lucide-react'
import JobForm from './JobForm'
import JobContactManager from './JobContactManager'
import CreateReminderModal from './modals/CreateReminderModal'
import { dmSans, archivo } from '@/lib/fonts'

// Types
interface JobListState {
  jobs: JobWithContacts[]
  loading: boolean
  error: string | null
}

import { SortField, SortConfig } from './jobs/types'
import ContactModal from './jobs/JobContactModal'
import SortableHeader from './jobs/SortableHeader'
import JobTableRow from './jobs/JobTableRow'
import { LoadingSkeleton, ErrorState, EmptyState } from './jobs/ListStates'
import StatusFilter from './jobs/StatusFilter'

export default function JobList({ initialJobId }: { initialJobId?: string | null } = {}) {
  const queryClient = useQueryClient()

  // State management
  const [state, setState] = useState<JobListState>({
    jobs: [],
    loading: true,
    error: null
  })
  
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortConfig, setSortConfig] = useState<SortConfig>({ 
    field: 'created_at', direction: 'desc' })
  const [showJobForm, setShowJobForm] = useState(false)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [showContactManager, setShowContactManager] = useState(false)
  
  const [showSalary, setShowSalary] = useState(false)

  // Reminder modal state
  const [showReminderModal, setShowReminderModal] = useState(false)
  const [reminderJob, setReminderJob] = useState<Job | null>(null)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [jobs, setJobs] = useState<Job[]>([])

  // Sorting function
  const sortJobs = useCallback((jobs: JobWithContacts[], config: SortConfig): JobWithContacts[] => {
    if (!config.field) return jobs

    return [...jobs].sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (config.field) {
        case 'job_title':
          aValue = a.job_title?.toLowerCase() || ''
          bValue = b.job_title?.toLowerCase() || ''
          break
        case 'company':
          aValue = a.company?.toLowerCase() || ''
          bValue = b.company?.toLowerCase() || ''
          break
        case 'status':
          // Custom sort order for status
          const statusOrder = {
            'bookmarked': 0,
            'interested': 1,
            'applied': 2,
            'interviewing': 3,
            'offered': 4,
            'onhold': 5,
            'withdrawn': 6,
            'rejected': 7,
            'noresponse': 8
          }
          aValue = statusOrder[a.status as keyof typeof statusOrder] ?? 999
          bValue = statusOrder[b.status as keyof typeof statusOrder] ?? 999
          break
        case 'location':
          aValue = a.location?.toLowerCase() || ''
          bValue = b.location?.toLowerCase() || ''
          break
        case 'salary':
          // Extract numeric value from salary string for proper sorting
          const extractSalaryNumber = (salary?: string | null) => {
            if (!salary) return 0
            const match = salary.match(/[\d,]+/)
            if (!match) return 0
            return parseInt(match[0].replace(/,/g, ''), 10)
          }
          aValue = extractSalaryNumber(a.salary)
          bValue = extractSalaryNumber(b.salary)
          break
        case 'created_at':
          aValue = new Date(a.created_at || '').getTime()
          bValue = new Date(b.created_at || '').getTime()
          break
        case 'updated_at':
          aValue = new Date(a.updated_at || '').getTime()
          bValue = new Date(b.updated_at || '').getTime()
          break
        default:
          return 0
      }

      if (aValue < bValue) {
        return config.direction === 'asc' ? -1 : 1
      }
      if (aValue > bValue) {
        return config.direction === 'asc' ? 1 : -1
      }
      return 0
    })
  }, [])

  // Handle sorting
  const handleSort = useCallback((field: SortField) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  // Memoized callbacks to prevent unnecessary re-renders
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value)
  }, [])

  const handleSearchClear = useCallback(() => {
    setSearchTerm('')
  }, [])

  const handleStatusFilterChange = useCallback((status: string) => {
    setStatusFilter(status)
  }, [])

  const handleEditJob = useCallback((job: Job) => {
    setSelectedJob(job)
    setShowJobForm(true)
  }, [])

  const handleDeleteJob = useCallback(async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job application?')) {
      return
    }

    try {
      const success = await deleteJob(jobId)
      
      if (success) {
        // Optimistic update
        setState(prev => ({
          ...prev,
          jobs: prev.jobs.filter(job => job.id !== jobId)
        }))
      } else {
        setState(prev => ({
          ...prev,
          error: 'Failed to delete job'
        }))
      }
    } catch (error) {
      console.error('Error deleting job:', error)
      setState(prev => ({
        ...prev,
        error: 'Failed to delete job'
      }))
    }
  }, [])

  const handleManageContacts = useCallback((job: Job) => {
    setSelectedJob(job)
    setShowContactManager(true)
  }, [])

  const handleContactClick = useCallback((contact: Contact) => {
    setSelectedContact(contact)
  }, [])

  const handleCreateReminder = useCallback((job: Job) => {
    setReminderJob(job)
    setShowReminderModal(true)
  }, [])

  // Cached job list — survives tab switches for up to 5 minutes
  // Declared before callbacks that reference loadJobs to avoid TDZ in minified output
  const { data: cachedJobs, isLoading: jobsLoading, error: jobsError, refetch: refetchJobs } = useQuery({
    queryKey: ['jobs'],
    queryFn: fetchJobsWithContacts,
    staleTime: 5 * 60 * 1000,
  })

  const loadJobs = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['jobs'] })
  }, [queryClient])

  const handleRetry = useCallback(() => {
    refetchJobs()
  }, [refetchJobs])

  const handleClearCacheRetry = useCallback(() => {
    clearJobsCache()
    refetchJobs()
  }, [refetchJobs])

  // Sync React Query result into existing state shape
  useEffect(() => {
    if (jobsLoading) {
      setState(prev => ({ ...prev, loading: true, error: null }))
      return
    }
    if (jobsError) {
      setState(prev => ({ ...prev, error: 'Failed to load jobs. Please try refreshing the page.', loading: false }))
      return
    }
    if (cachedJobs) {
      setState(prev => ({ ...prev, jobs: cachedJobs, loading: false, error: null }))
      // cachedJobs are already full Job rows; the previous field-by-field copy
      // silently dropped user_id (and any column added later).
      setJobs(cachedJobs)
    }
  }, [cachedJobs, jobsLoading, jobsError])

  // Deep-link: open job form when arriving from a reminder email link
  const deepLinkHandled = useRef(false)
  useEffect(() => {
    if (deepLinkHandled.current) return
    if (!initialJobId || !cachedJobs || cachedJobs.length === 0) return
    deepLinkHandled.current = true
    const job = cachedJobs.find(j => j.id === initialJobId)
    if (job) {
      setSelectedJob(job)
      setShowJobForm(true)
    }
  }, [initialJobId, cachedJobs])

  const handleCloseContactManager = useCallback(() => {
    setShowContactManager(false)
    setSelectedJob(null)
    // Reload data to get updated contacts
    loadJobs()
  }, [loadJobs])

  const handleJobFormSubmit = useCallback((job: Job) => {
    if (selectedJob) {
      // Update existing job
      setState(prev => ({
        ...prev,
        jobs: prev.jobs.map(j => j.id === job.id ? { ...j, ...job, contacts: j.contacts } : j)
      }))
    } else {
      // Add new job (will be reloaded)
      loadJobs()
    }
    setShowJobForm(false)
    setSelectedJob(null)
  }, [selectedJob, loadJobs])

  const handleAddJob = useCallback(() => {
    setShowJobForm(true)
  }, [])

  const handleCancelJobForm = useCallback(() => {
    setShowJobForm(false)
    setSelectedJob(null)
  }, [])

  const handleCloseContactModal = useCallback(() => {
    setSelectedContact(null)
  }, [])

  const handleReminderModalClose = useCallback(() => {
    setShowReminderModal(false)
    setReminderJob(null)
  }, [])

  const handleReminderModalSuccess = useCallback(() => {
    setShowReminderModal(false)
    setReminderJob(null)
    // Could optionally show a success message or refresh data
  }, [])

  // Load contacts for reminder modal (you might want to implement getContacts if not available)
  useEffect(() => {
    const loadContacts = async () => {
      try {
        // Import getContacts or implement similar function
        // const contactsData = await getContacts()
        // setContacts(contactsData)
        setContacts([]) // Placeholder until you implement contact loading
      } catch (error) {
        console.error('Error loading contacts:', error)
        setContacts([])
      }
    }

    loadContacts()
  }, [])

  // Memoized status counts - dynamic approach based on actual data
  const statusCounts = useMemo(() => {
    if (!state.jobs || !Array.isArray(state.jobs)) {
      return { all: 0 }
    }
    
    const counts: Record<string, number> = { all: state.jobs.length }
    
    state.jobs.forEach(job => {
      if (job && job.status) {
        // Use the exact status from the job (no normalization)
        counts[job.status] = (counts[job.status] || 0) + 1
      }
    })
    
    return counts
  }, [state.jobs])

  // Memoized filtered and sorted jobs
  const processedJobs = useMemo(() => {
    if (!state.jobs || !Array.isArray(state.jobs) || state.jobs.length === 0) {
      return []
    }
    
    const searchLower = searchTerm.toLowerCase().trim()
    
    // First filter
    const filteredJobs = state.jobs.filter(job => {
      if (!job) return false
      
      // Status filter - use exact matching (most selective filter first)
      if (statusFilter !== 'all' && job.status !== statusFilter) {
        return false
      }
      
      // Search filter (only if there's a search term)
      if (searchLower) {
        return (
          job.company?.toLowerCase().includes(searchLower) ||
          job.job_title?.toLowerCase().includes(searchLower) ||
          job.notes?.toLowerCase().includes(searchLower) ||
          job.location?.toLowerCase().includes(searchLower)
        )
      }
      
      return true
    })

    // Then sort
    return sortJobs(filteredJobs, sortConfig)
  }, [state.jobs, searchTerm, statusFilter, sortConfig, sortJobs])

  // ESC key handling
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showJobForm) {
          setShowJobForm(false)
          setSelectedJob(null)
        }
        if (selectedContact) {
          setSelectedContact(null)
        }
        if (showContactManager) {
          setShowContactManager(false)
          setSelectedJob(null)
        }
        if (showReminderModal) {
          setShowReminderModal(false)
          setReminderJob(null)
        }
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [showJobForm, selectedContact, showContactManager, showReminderModal])

  // Loading state
  if (state.loading) {
    return <LoadingSkeleton />
  }

  // Error state with retry option
  if (state.error) {
    return (
      <ErrorState 
        error={state.error}
        onRetry={handleRetry}
        onClearCacheRetry={handleClearCacheRetry}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with inline search and Add Job button - More robust mobile responsive */}
      <div className="space-y-4 lg:space-y-0">
        {/* Desktop and Tablet: Single row with search and actions (1024px and up) */}
        <div className="hidden lg:flex justify-between items-center gap-4">
          {/* Search Bar - V2 Style */}
          <div className="relative flex-1 max-w-2xl">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search jobs by company, title, or notes..."
              value={searchTerm}
              onChange={handleSearchChange}
              className={`w-full px-4 py-3 pl-12 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors ${dmSans.className}`}
            />
            {searchTerm && (
              <button
                onClick={handleSearchClear}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowSalary(s => !s)}
              title={showSalary ? 'Hide salary' : 'Show salary'}
              className={`px-2.5 py-2 text-sm font-bold rounded-lg border-2 transition-colors ${dmSans.className} ${showSalary ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'}`}
            >
              $
            </button>
            <span className={`text-sm font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg border-2 border-slate-200 ${dmSans.className}`}>
              {processedJobs.length} application{processedJobs.length !== 1 ? 's' : ''}
            </span>

            <button
              onClick={handleAddJob}
              className={`flex items-center space-x-2 px-6 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all duration-200 shadow-md hover:shadow-lg ${dmSans.className}`}
            >
              <Plus className="w-5 h-5" />
              <span>Add Job</span>
            </button>
          </div>
        </div>

        {/* Mobile and Small Tablet: Stacked layout (below 1024px) */}
        <div className="lg:hidden">
          {/* Action buttons row */}
          <div className="flex justify-between items-center mb-4">
            <span className={`text-lg font-bold text-slate-900 ${archivo.className}`}>Jobs</span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowSalary(s => !s)}
                title={showSalary ? 'Hide salary' : 'Show salary'}
                className={`px-2 py-2 text-sm font-bold rounded-lg border-2 transition-colors ${dmSans.className} ${showSalary ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'}`}
              >
                $
              </button>
              <span className={`text-sm font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg border-2 border-slate-200 ${dmSans.className}`}>
                {processedJobs.length}
              </span>

              <button
                onClick={handleAddJob}
                className={`flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all duration-200 shadow-md ${dmSans.className}`}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Job</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>

          {/* Search Bar - Full width on mobile */}
          <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={handleSearchChange}
              className={`w-full px-4 py-3 pl-12 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors ${dmSans.className}`}
            />
            {searchTerm && (
              <button
                onClick={handleSearchClear}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs - Dynamic based on actual job data */}
      <StatusFilter 
        statusCounts={statusCounts}
        statusFilter={statusFilter}
        onStatusChange={handleStatusFilterChange}
      />

      {/* Jobs Table */}
      {processedJobs.length === 0 ? (
        <EmptyState
          hasJobs={state.jobs.length > 0}
          onAddJob={handleAddJob}
        />
      ) : (
        <div className="bg-white rounded-2xl border-2 border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className={`min-w-full divide-y-2 divide-slate-200 table-fixed ${dmSans.className}`}>
              <thead className="bg-slate-50">
                <tr>
                  <SortableHeader
                    field="job_title"
                    label="Job Title"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    className="w-[23%] min-w-[120px]"
                  />
                  <SortableHeader
                    field="company"
                    label="Company"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    className="w-[18%] min-w-[100px]"
                  />
                  <SortableHeader
                    field="status"
                    label="Status"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    className="w-[16%] min-w-[80px] hidden sm:table-cell"
                  />
                  <SortableHeader
                    field="location"
                    label="Location"
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    className="w-[12%] min-w-[80px] hidden md:table-cell"
                  />
                  {showSalary && (
                    <SortableHeader
                      field="salary"
                      label="Salary"
                      sortConfig={sortConfig}
                      onSort={handleSort}
                      className="w-[10%] min-w-[80px] hidden lg:table-cell"
                    />
                  )}
                  <th className="px-4 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wide w-[14%] min-w-[120px] hidden xl:table-cell">
                    Contacts
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wide w-[17%] min-w-[140px] sticky right-0 bg-slate-50">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-200 bg-white">
                {processedJobs.map((job) => (
                  <JobTableRow
                    key={job.id}
                    job={job}
                    onEdit={handleEditJob}
                    onDelete={handleDeleteJob}
                    onManageContacts={handleManageContacts}
                    onContactClick={handleContactClick}
                    onCreateReminder={handleCreateReminder}
                    showSalary={showSalary}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contact Details Modal */}
      {selectedContact && (
        <ContactModal
          contact={selectedContact}
          onClose={handleCloseContactModal}
        />
      )}

      {/* Contact Manager Modal */}
      {showContactManager && selectedJob && (
        <JobContactManager
          jobId={selectedJob.id}
          onClose={handleCloseContactManager}
        />
      )}

      {/* Job Form Modal */}
      {showJobForm && (
        <JobForm
          job={selectedJob}
          onJobAdded={handleJobFormSubmit}
          onCancel={handleCancelJobForm}
        />
      )}

      {/* Reminder Modal */}
      {showReminderModal && reminderJob && (
        <CreateReminderModal
          isOpen={showReminderModal}
          onClose={handleReminderModalClose}
          onSuccess={handleReminderModalSuccess}
          editingReminder={null}
          contacts={contacts}
          jobs={jobs}
          prefilledJob={reminderJob}
        />
      )}
    </div>
  )
}