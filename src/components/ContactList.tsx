// src/components/ContactList.tsx - V2 Aesthetic
'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Contact } from '@/lib/supabase'
import { getContactsLite, getContactById, deleteContact } from '@/lib/contacts'
import { getJobsForContacts } from '@/lib/jobContacts'
import { Plus, Search, Users, X, MessageCircle, MessageSquare, Clock } from 'lucide-react'
import ContactForm from './ContactForm'
import CreateReminderModal from './modals/CreateReminderModal'
import { dmSans, archivo } from '@/lib/fonts'
import { searchInteractions, InteractionSearchResult } from '@/lib/interactions'
import InteractionSearchResultCard from '@/components/InteractionSearchResult'

// Lazy-loaded InteractionList to avoid loading it until needed
import { lazy, Suspense } from 'react'
const InteractionList = lazy(() => import('./InteractionList'))
// Import new hybrid components
import ResizablePanel from './ui/ResizablePanel'
import BottomSheet from './ui/BottomSheet'
import { useDebounce } from '@/hooks/useDebounce'
import ContactCard from './contacts/ContactCard'
import ContactModal from './contacts/ContactModal'

// Constants for performance
const DEBOUNCE_DELAY = 600

export default function ContactList({ initialContactId }: { initialContactId?: string | null } = {}) {
  const queryClient = useQueryClient()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [allContacts, setAllContacts] = useState<Contact[]>([]) // Full unfiltered list for name lookup and suggestions
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingContact, setEditingContact] = useState<Contact | null>(null)
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchMode, setSearchMode] = useState<'contacts' | 'interactions'>('contacts')
  const [interactionResults, setInteractionResults] = useState<InteractionSearchResult[]>([])
  const [interactionSearchLoading, setInteractionSearchLoading] = useState(false)
  const [modalContact, setModalContact] = useState<Contact | null>(null)
  const [contactIdToJobs, setContactIdToJobs] = useState<Record<string, any[]>>({})
  const [displayedContactsCount, setDisplayedContactsCount] = useState(20)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Reminder modal state
  const [showReminderModal, setShowReminderModal] = useState(false)
  const [reminderContact, setReminderContact] = useState<Contact | null>(null)
  const [jobs, setJobs] = useState<any[]>([])

  // Mobile interactions state
  const [showMobileInteractions, setShowMobileInteractions] = useState(false)
  
  // Track available width for responsive grid
  const [availableWidth, setAvailableWidth] = useState<number>(1200)
  const [isClient, setIsClient] = useState(false)

  // Calculate optimal grid columns based on available width
  const getGridColumns = useCallback(() => {
    if (!isClient) return '3' // Default to 3 during SSR
    
    // Mobile breakpoint - always single column on small screens
    if (typeof window !== 'undefined' && window.innerWidth < 640) return '1'
    
    // For larger screens, base it on the available width of the contacts area
    // Each card needs roughly 300px minimum width + gap
    const cardMinWidth = 300
    const gapWidth = 16 // 4 * 4px (gap-4)
    
    if (availableWidth >= (cardMinWidth * 3) + (gapWidth * 2)) return '3'
    if (availableWidth >= (cardMinWidth * 2) + gapWidth) return '2'
    return '1'
  }, [availableWidth, isClient])

  const gridCols = getGridColumns()
  
  // Debug: Log grid changes for development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`Grid columns: ${gridCols}, Available width: ${availableWidth}px`)
    }
  }, [gridCols, availableWidth])
  
  // Debug: Log mobile interactions state
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Mobile interactions state:', {
        isClient,
        showMobileInteractions,
        selectedContactId,
        isOpen: showMobileInteractions && !!selectedContactId
      })
    }
  }, [isClient, showMobileInteractions, selectedContactId])

  // Set client flag after mount
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Debounced search term for performance
  const debouncedSearchTerm = useDebounce(searchTerm, DEBOUNCE_DELAY)

  // Cached base contact list — survives tab switches for up to 5 minutes
  const { data: cachedContacts, isLoading: cachedLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: async () => {
      const data = await getContactsLite() as unknown as Contact[]
      return data
    },
    staleTime: 5 * 60 * 1000,
  })

  // Sync cached contacts into local state and kick off job counts
  useEffect(() => {
    if (cachedContacts) {
      setAllContacts(cachedContacts)
      setLoading(false)
      if (cachedContacts.length > 0) {
        getJobsForContacts(cachedContacts.map((c) => c.id))
          .then((map) => setContactIdToJobs(map))
          .catch((e) => {
            console.error('Error fetching jobs for contacts:', e)
            setContactIdToJobs({})
          })
      }
    }
  }, [cachedContacts])

  // Client-side filtering — instant, no network requests
  useEffect(() => {
    if (!cachedContacts) return
    const term = searchTerm.trim().toLowerCase()
    if (!term) {
      setContacts(cachedContacts)
      return
    }
    setContacts(cachedContacts.filter(c =>
      c.name?.toLowerCase().includes(term) ||
      c.company?.toLowerCase().includes(term) ||
      c.job_title?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.current_location?.toLowerCase().includes(term) ||
      c.notes?.toLowerCase().includes(term)
    ))
  }, [searchTerm, cachedContacts])

  // Loading state: reflect React Query loading on initial mount
  useEffect(() => {
    setLoading(cachedLoading)
  }, [cachedLoading])

  // Deep-link: open contact modal when arriving from a reminder email link
  const deepLinkHandled = useRef(false)
  useEffect(() => {
    if (deepLinkHandled.current) return
    if (!initialContactId || !cachedContacts || cachedContacts.length === 0) return
    deepLinkHandled.current = true
    getContactById(initialContactId).then((contact) => {
      if (contact) setModalContact(contact)
    }).catch(() => { /* ignore — contact may not exist */ })
  }, [initialContactId, cachedContacts])

  const loadContacts = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['contacts'] })
  }, [queryClient])

  useEffect(() => {
    if (searchMode !== 'interactions') return
    if (!debouncedSearchTerm.trim()) {
      setInteractionResults([])
      return
    }
    let cancelled = false
    setInteractionSearchLoading(true)
    searchInteractions(debouncedSearchTerm)
      .then(results => { if (!cancelled) setInteractionResults(results) })
      .catch(() => { if (!cancelled) setInteractionResults([]) })
      .finally(() => { if (!cancelled) setInteractionSearchLoading(false) })
    return () => { cancelled = true }
  }, [debouncedSearchTerm, searchMode])

  const handleDelete = useCallback(async (id: string) => {
    if (confirm('Are you sure you want to delete this contact?')) {
      const success = await deleteContact(id)
      if (success) {
        loadContacts()
        if (selectedContactId === id) {
          setSelectedContactId(null)
        }
      }
    }
  }, [selectedContactId, loadContacts])

  const handleFormSuccess = useCallback(() => {
    setShowForm(false)
    setEditingContact(null)
    loadContacts()
  }, [loadContacts])

  const handleEditContact = useCallback((contact: Contact) => {
    // Contact already has all fields from getContactsLite — no re-fetch needed
    setEditingContact(contact)
    setShowForm(true)
  }, [])

  // Close mobile interactions when contact selection changes
  useEffect(() => {
    if (!selectedContactId) {
      setShowMobileInteractions(false)
    }
  }, [selectedContactId])

  // Track available width for responsive grid
  useEffect(() => {
    if (!isClient) return
    
    const mainArea = document.querySelector('.contacts-main-area')
    if (!mainArea) {
      // If not found immediately, try again in next frame
      requestAnimationFrame(() => {
        const mainAreaRetry = document.querySelector('.contacts-main-area')
        if (mainAreaRetry) {
          setAvailableWidth(mainAreaRetry.getBoundingClientRect().width)
        }
      })
      return
    }

    // Initial width measurement
    setAvailableWidth(mainArea.getBoundingClientRect().width)

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Use getBoundingClientRect for more accurate measurements
        const newWidth = entry.target.getBoundingClientRect().width
        setAvailableWidth(newWidth)
      }
    })

    resizeObserver.observe(mainArea)
    
    // Also listen for window resize to handle mobile orientation changes
    const handleWindowResize = () => {
      const currentWidth = mainArea.getBoundingClientRect().width
      setAvailableWidth(currentWidth)
    }
    
    window.addEventListener('resize', handleWindowResize)
    
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', handleWindowResize)
    }
  }, [isClient])

  const handleCreateReminder = useCallback((contact: Contact) => {
    setReminderContact(contact)
    setShowReminderModal(true)
  }, [])

  const handleOpenSnooze = useCallback(async (contact: Contact) => {
    // Open the contact modal focused on the snooze controls
    const full = await getContactById(contact.id)
    if (full) setModalContact(full)
  }, [])

  const handleReminderModalClose = useCallback(() => {
    setShowReminderModal(false)
    setReminderContact(null)
  }, [])

  const handleReminderModalSuccess = useCallback(() => {
    setShowReminderModal(false)
    setReminderContact(null)
    // Could optionally show a success message
  }, [])

  // Create a map for quick contact lookup by name (memoized)
  // Use allContacts (full list) so mutual connection links work even when search is active
  const contactNameMap = useMemo(() => {
    const map = new Map<string, Contact>()
    allContacts.forEach(contact => {
      const safeName = (contact.name || '').toLowerCase().trim()
      if (safeName) {
        map.set(safeName, contact)
      }
    })
    return map
  }, [allContacts])

  // Handle clicking on mutual connection
  const handleMutualConnectionClick = useCallback(async (connectionName: string) => {
    const contact = contactNameMap.get(connectionName.toLowerCase().trim())
    if (contact) {
      const full = await getContactById(contact.id)
      handleEditContact(full || contact)
    }
  }, [contactNameMap, handleEditContact])

  // Server-side search handles filtering; contacts state already contains correct results
  const filteredContacts = contacts

  // Paginated contacts for better performance with large lists
  const displayedContacts = useMemo(() => {
    return filteredContacts.slice(0, displayedContactsCount)
  }, [filteredContacts, displayedContactsCount])

  const hasMoreContacts = filteredContacts.length > displayedContactsCount

  const loadMoreContacts = useCallback(async () => {
    setIsLoadingMore(true)
    await new Promise(resolve => setTimeout(resolve, 100))
    setDisplayedContactsCount(prev => Math.min(prev + 20, filteredContacts.length))
    setIsLoadingMore(false)
  }, [filteredContacts.length])

  // Reset pagination when search changes
  useEffect(() => {
    setDisplayedContactsCount(20)
  }, [searchTerm])

  // Load jobs for reminder modal
  useEffect(() => {
    const loadJobs = async () => {
      try {
        // Import fetchJobs or implement similar function
        // const jobsData = await fetchJobs()
        // setJobs(jobsData)
        setJobs([]) // Placeholder until you implement job loading
      } catch (error) {
        console.error('Error loading jobs:', error)
        setJobs([])
      }
    }

    loadJobs()
  }, [])

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex justify-between items-center">
          <div className="h-10 bg-slate-200 rounded w-32"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="col-span-full lg:col-span-2 xl:col-span-2 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card p-3">
                <div className="animate-pulse space-y-2">
                  <div className="flex justify-between">
                    <div className="h-5 bg-slate-200 rounded w-32"></div>
                    <div className="flex space-x-1">
                      <div className="h-4 bg-slate-200 rounded w-8"></div>
                      <div className="h-4 bg-slate-200 rounded w-8"></div>
                      <div className="h-4 bg-slate-200 rounded w-8"></div>
                    </div>
                  </div>
                  <div className="h-3 bg-slate-200 rounded w-48"></div>
                  <div className="h-3 bg-slate-200 rounded w-full"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with search and Add Contact button - More robust mobile responsive */}
      <div className="space-y-4 lg:space-y-0">
        {/* Desktop and Tablet: Single row with search and actions (768px and up) */}
        <div className="hidden lg:flex justify-between items-center gap-4">
          {/* Search mode toggle + bar */}
          <div className="flex flex-col gap-2 flex-1 max-w-2xl">
            {/* Mode toggle */}
            <div className="flex items-center gap-1 self-start bg-slate-100 rounded-lg p-1 border border-slate-200">
              <button
                onClick={() => { setSearchMode('contacts'); setSearchTerm(''); setInteractionResults([]) }}
                className={`px-3 py-1 rounded-md text-sm font-semibold transition-all duration-150 ${searchMode === 'contacts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'} ${dmSans.className}`}
              >
                Contacts
              </button>
              <button
                onClick={() => { setSearchMode('interactions'); setSearchTerm(''); setInteractionResults([]) }}
                className={`px-3 py-1 rounded-md text-sm font-semibold transition-all duration-150 ${searchMode === 'interactions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'} ${dmSans.className}`}
              >
                Interactions
              </button>
            </div>
            {/* Search Bar - V2 Style */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder={searchMode === 'contacts' ? 'Search contacts by name, company, email, experience, education, or connections...' : 'Search interactions by summary, notes, or contact name...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setSelectedContactId(null)}
                className={`w-full px-4 py-3 pl-12 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors ${dmSans.className}`}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className={`text-sm font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg border-2 border-slate-200 ${dmSans.className}`}>
              {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
            </span>

            <button
              onClick={() => setShowForm(true)}
              className={`flex items-center space-x-2 px-6 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all duration-200 shadow-md hover:shadow-lg ${dmSans.className}`}
            >
              <Plus className="w-5 h-5" />
              <span>Add Contact</span>
            </button>
          </div>
        </div>

        {/* Mobile and Small Tablet: Stacked layout (below 1024px) */}
        <div className="lg:hidden">
          {/* Action buttons row */}
          <div className="flex justify-between items-center mb-4">
            <span className={`text-lg font-bold text-slate-900 ${archivo.className}`}>Contacts</span>
            <div className="flex items-center space-x-2">
              <span className={`text-sm font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg border-2 border-slate-200 ${dmSans.className}`}>
                {filteredContacts.length}
              </span>

              <button
                onClick={() => setShowForm(true)}
                className={`flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all duration-200 shadow-md ${dmSans.className}`}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Contact</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 mb-2 bg-slate-100 rounded-lg p-1 border border-slate-200 self-start">
            <button
              onClick={() => { setSearchMode('contacts'); setSearchTerm(''); setInteractionResults([]) }}
              className={`px-3 py-1 rounded-md text-sm font-semibold transition-all duration-150 ${searchMode === 'contacts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'} ${dmSans.className}`}
            >
              Contacts
            </button>
            <button
              onClick={() => { setSearchMode('interactions'); setSearchTerm(''); setInteractionResults([]) }}
              className={`px-3 py-1 rounded-md text-sm font-semibold transition-all duration-150 ${searchMode === 'interactions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'} ${dmSans.className}`}
            >
              Interactions
            </button>
          </div>
          {/* Search Bar - Full width on mobile */}
          <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder={searchMode === 'contacts' ? 'Search contacts...' : 'Search interactions...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setSelectedContactId(null)}
              className={`w-full px-4 py-3 pl-12 border-2 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors ${dmSans.className}`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hybrid Main Content Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Contact List - Flexible Width */}
        <div className="flex-1 min-w-0 contacts-main-area px-4 sm:px-0">
          {searchMode === 'contacts' ? (
            <>
              {displayedContacts.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-slate-500 mb-2">
                    {searchTerm ? 'No contacts found' : 'No contacts yet'}
                  </h3>
                  <p className="text-slate-400 mb-6">
                    {searchTerm
                      ? 'Try adjusting your search terms or clear the search to see all contacts.'
                      : 'Start building your professional network by adding your first contact.'
                    }
                  </p>
                  {!searchTerm && (
                    <button
                      onClick={() => setShowForm(true)}
                      className="btn-primary"
                    >
                      Add Your First Contact
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Contact Cards in Grid Layout - Dynamic responsive grid */}
                  <div
                    className="grid gap-4"
                    style={{
                      gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                      transition: 'grid-template-columns 0.3s ease'
                    }}
                  >
                    {displayedContacts.map((contact, index) => (
                      <ContactCard
                        key={contact.id}
                        contact={contact}
                        index={index}
                        isSelected={selectedContactId === contact.id}
                        contactIdToJobs={contactIdToJobs}
                        contactNameMap={contactNameMap}
                        onClick={(id) => {
                          setSelectedContactId(id)
                          // On mobile, show bottom sheet when contact is selected
                          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                            setShowMobileInteractions(true)
                          }
                        }}
                        onEdit={handleEditContact}
                        onDelete={handleDelete}
                        onMutualConnectionClick={handleMutualConnectionClick}
                        onCreateReminder={handleCreateReminder}
                        onSnooze={handleOpenSnooze}
                      />
                    ))}
                  </div>

                  {/* Load More Button */}
                  {hasMoreContacts && (
                    <div className="text-center py-6">
                      <button
                        onClick={loadMoreContacts}
                        disabled={isLoadingMore}
                        className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                          isLoadingMore
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-blue-500 text-white hover:bg-blue-600 hover:scale-105'
                        }`}
                      >
                        {isLoadingMore ? (
                          <span className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                            <span>Loading...</span>
                          </span>
                        ) : (
                          `Load More Contacts (${filteredContacts.length - displayedContactsCount} remaining)`
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {!debouncedSearchTerm.trim() ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className={`text-slate-400 ${dmSans.className}`}>Type to search your interactions</p>
                </div>
              ) : interactionSearchLoading ? (
                <div className="space-y-3">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : interactionResults.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className={`text-slate-500 ${dmSans.className}`}>No interactions found for &ldquo;{debouncedSearchTerm}&rdquo;</p>
                </div>
              ) : (
                <>
                  <p className={`text-sm text-slate-500 ${dmSans.className}`}>{interactionResults.length} result{interactionResults.length !== 1 ? 's' : ''}</p>
                  {interactionResults.map(result => (
                    <InteractionSearchResultCard
                      key={result.id}
                      result={result}
                      onOpenContact={async (contactId) => {
                        const fullContact = await getContactById(contactId)
                        if (fullContact) {
                          setEditingContact(fullContact)
                          setShowForm(true)
                        }
                      }}
                    />
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Desktop Resizable Panel - Hidden on mobile */}
        {selectedContactId && (
          <div className="hidden lg:block">
            <ResizablePanel
              defaultWidth={350}
              minWidth={300}
              maxWidth={600}
              storageKey="interactions-panel-width"
              position="right"
            >
              <div className="card p-6 h-full overflow-hidden">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center space-x-2">
                    <MessageCircle className="w-5 h-5" />
                    <span>Interactions</span>
                  </h3>
                  <button
                    onClick={async () => {
                      if (!selectedContactId) return
                      const full = await getContactById(selectedContactId)
                      if (full) setModalContact(full)
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all"
                    title="Snooze follow-up reminders"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-auto">
                  <Suspense fallback={
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                          <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-slate-200 rounded w-full mb-1"></div>
                          <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                        </div>
                      ))}
                    </div>
                  }>
                    <InteractionList contactId={selectedContactId} />
                  </Suspense>
                </div>
              </div>
            </ResizablePanel>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet */}
      {isClient && (
        <BottomSheet
            isOpen={showMobileInteractions && !!selectedContactId}
            onClose={() => {
              setShowMobileInteractions(false)
              setSelectedContactId(null)
            }}
            title="Interactions"
            snapPoints={[160, 400, 600]}
            defaultSnap={1}
          >
          {selectedContactId && (
            <Suspense fallback={
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-slate-200 rounded w-full mb-1"></div>
                    <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                  </div>
                ))}
              </div>
            }>
              <InteractionList contactId={selectedContactId} compact={true} />
            </Suspense>
          )}
          </BottomSheet>
      )}

      {/* Contact Form Modal */}
      {showForm && (
        <ContactForm
          contact={editingContact}
          onSuccess={handleFormSuccess}
          onCancel={() => {
            setShowForm(false)
            setEditingContact(null)
          }}
          allContacts={allContacts}
        />
      )}

      {/* Contact Detail Modal */}
      {modalContact && (
        <ContactModal
          contact={modalContact}
          onClose={() => setModalContact(null)}
          onEdit={(contact) => {
            setModalContact(null)
            handleEditContact(contact)
          }}
        />
      )}

      {/* Reminder Modal */}
      {showReminderModal && reminderContact && (
        <CreateReminderModal
          isOpen={showReminderModal}
          onClose={handleReminderModalClose}
          onSuccess={handleReminderModalSuccess}
          editingReminder={null}
          contacts={contacts}
          jobs={jobs}
          prefilledContact={reminderContact}
        />
      )}
    </div>
  )
}