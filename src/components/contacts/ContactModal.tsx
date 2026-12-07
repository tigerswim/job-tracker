'use client'

import { useState, useCallback, memo } from 'react'
import { Contact } from '@/lib/supabase'
import { updateContact } from '@/lib/contacts'
import { snoozeUntil, SnoozeDuration } from '@/lib/snooze-hmac'
import { Mail, Phone, Building, Edit, X, MessageCircle, Linkedin, User, GraduationCap, Briefcase, Network, ExternalLink, Clock } from 'lucide-react'
import ContactJobLinks from '@/components/ContactJobLinks'
import ResizableTextArea from '@/components/ui/ResizableTextArea'

// Contact Modal Component (unchanged but memoized)
interface ContactModalProps {
  contact: Contact
  onClose: () => void
  onEdit: (contact: Contact) => void
}

const ContactModal = memo(({ contact, onClose, onEdit }: ContactModalProps) => {
  const formatExperience = useCallback((contact: Contact) => {
    if (!contact.experience || contact.experience.length === 0) return null
    const currentRole = contact.experience.find(exp => exp.is_current)
    const mostRecentRole = contact.experience[0]
    const displayRole = currentRole || mostRecentRole
    if (displayRole) {
      return `${displayRole.title} at ${displayRole.company}`
    }
    return null
  }, [])

  const formatEducation = useCallback((contact: Contact) => {
    if (!contact.education || contact.education.length === 0) return null
    const recentEducation = contact.education[0]
    return `${recentEducation.degree_and_field}, ${recentEducation.institution}`
  }, [])

  const [showSnoozeMenu, setShowSnoozeMenu] = useState(false)
  const [snoozeLoading, setSnoozeLoading] = useState(false)
  const [localSnoozedUntil, setLocalSnoozedUntil] = useState<string | null>(
    contact.followup_snoozed_until ?? null
  )

  const isSnoozed = localSnoozedUntil && new Date(localSnoozedUntil) > new Date()

  async function applySnooze(duration: SnoozeDuration) {
    setSnoozeLoading(true)
    setShowSnoozeMenu(false)
    const until = snoozeUntil(duration)
    setLocalSnoozedUntil(until.toISOString())
    await updateContact(contact.id, { followup_snoozed_until: until.toISOString() })
    setSnoozeLoading(false)
  }

  async function clearSnooze() {
    setSnoozeLoading(true)
    await updateContact(contact.id, { followup_snoozed_until: null })
    setLocalSnoozedUntil(null)
    setSnoozeLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Backdrop - subtle, semi-transparent */}
      <div
        className="absolute inset-0 bg-black/20 pointer-events-auto"
        onClick={onClose}
      />

      {/* Slide-in Panel */}
      <div className="fixed top-0 right-0 h-full w-full md:w-[700px] lg:w-[800px] bg-white shadow-2xl pointer-events-auto transform transition-transform duration-300 ease-out animate-slide-in-right overflow-hidden flex flex-col">
        {/* Header - Fixed at top */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-3 text-white flex-shrink-0">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold truncate">{contact.name}</h2>
                <p className="text-blue-100 text-xs truncate">Contact Details</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
              <button
                onClick={() => onEdit(contact)}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
                title="Edit contact"
              >
                <Edit className="w-3 h-3" />
              </button>
              {/* Snooze button */}
              <div className="relative">
                <button
                  onClick={() => setShowSnoozeMenu(v => !v)}
                  disabled={snoozeLoading}
                  className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
                  title="Snooze follow-up reminders"
                >
                  <Clock className="w-3 h-3" />
                </button>
                {showSnoozeMenu && (
                  <div className="absolute right-0 top-8 bg-white text-slate-800 rounded-lg shadow-lg border border-slate-200 z-10 min-w-[160px]">
                    <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-100">
                      Snooze follow-ups
                    </div>
                    {(['1w', '1m', '3m', 'indefinite'] as const).map(d => (
                      <button
                        key={d}
                        onClick={() => applySnooze(d)}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50"
                      >
                        {({ '1w': '1 week', '1m': '1 month', '3m': '3 months', 'indefinite': 'Indefinitely' } as Record<string, string>)[d]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <div className="space-y-4">
            {/* Snooze status badge */}
            {isSnoozed && (
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-sm">
                <span className="text-amber-800">
                  Follow-ups snoozed until{' '}
                  {new Date(localSnoozedUntil!).getFullYear() >= 2099
                    ? 'further notice'
                    : new Date(localSnoozedUntil!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                <button
                  onClick={clearSnooze}
                  className="text-amber-600 hover:text-amber-800 text-xs underline ml-2"
                >
                  Clear
                </button>
              </div>
            )}
            {/* Current Role */}
            {(contact.job_title && contact.company) || formatExperience(contact) ? (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                  <Building className="w-3 h-3" />
                  <span>Current Role</span>
                </h3>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                  {contact.job_title && contact.company ? (
                    <p className="font-medium text-xs">{contact.job_title} at {contact.company}</p>
                  ) : (
                    formatExperience(contact) && (
                      <p className="font-medium text-xs">{formatExperience(contact)}</p>
                    )
                  )}
                </div>
              </div>
            ) : null}

            {/* Contact Information */}
            <div>
              <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                <Mail className="w-3 h-3" />
                <span>Contact Information</span>
              </h3>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-2">
                {contact.email && (
                  <div className="flex items-center space-x-2 text-xs">
                    <Mail className="w-3 h-3 text-slate-400" />
                    <span>{contact.email}</span>
                  </div>
                )}
                {contact.phone && (
                  <div className="flex items-center space-x-2 text-xs">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{contact.phone}</span>
                  </div>
                )}
                {contact.linkedin_url && (
                  <div className="flex items-center space-x-2 text-xs">
                    <Linkedin className="w-3 h-3 text-slate-400" />
                    <a 
                      href={contact.linkedin_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                    >
                      <span>LinkedIn Profile</span>
                      <ExternalLink className="w-2 h-2" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Education */}
            {formatEducation(contact) && (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                  <GraduationCap className="w-3 h-3" />
                  <span>Education</span>
                </h3>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                  <p className="text-xs">{formatEducation(contact)}</p>
                </div>
              </div>
            )}

            {/* Work Experience */}
            {contact.experience && contact.experience.length > 0 && (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                  <Briefcase className="w-3 h-3" />
                  <span>Work Experience</span>
                </h3>
                <div className="space-y-2">
                  {contact.experience.map((exp, index) => (
                    <div key={exp.id || index} className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-xs">{exp.title}</h4>
                        {exp.is_current && (
                          <span className="px-1.5 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mb-1">{exp.company}</p>
                      {(exp.start_date || exp.end_date) && (
                        <p className="text-xs text-slate-500 mb-2">
                          {exp.start_date} - {exp.is_current ? 'Present' : (exp.end_date || 'Present')}
                        </p>
                      )}
                      {exp.description && (
                        <div className="mt-2">
                          <ResizableTextArea
                            value={exp.description || ''}
                            readOnly
                            minHeight={80}
                            maxHeight={300}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mutual Connections */}
            {contact.mutual_connections && contact.mutual_connections.length > 0 && (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                  <Network className="w-3 h-3" />
                  <span>Mutual Connections</span>
                </h3>
                <div className="bg-slate-50 rounded-lg p-2 border border-slate-200">
                  <div className="flex flex-wrap gap-1">
                    {contact.mutual_connections.map((connection, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs"
                      >
                        {connection}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Linked Jobs */}
            <div>
              <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                <Briefcase className="w-3 h-3" />
                <span>Associated Job Applications</span>
              </h3>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                <ContactJobLinks contactId={contact.id} compact={false} />
              </div>
            </div>

            {/* Notes */}
            {contact.notes && (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-medium mb-2 text-sm">
                  <MessageCircle className="w-3 h-3" />
                  <span>Notes</span>
                </h3>
                <ResizableTextArea
                  value={contact.notes || ''}
                  readOnly
                  minHeight={100}
                  maxHeight={400}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})
ContactModal.displayName = 'ContactModal'

export default ContactModal
