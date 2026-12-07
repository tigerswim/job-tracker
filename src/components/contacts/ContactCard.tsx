'use client'

import { useCallback, memo } from 'react'
import { Contact } from '@/lib/supabase'
import { Mail, Phone, Building, Edit, Trash2, Linkedin, User, GraduationCap, Briefcase, Network, Bell, Clock } from 'lucide-react'
import { dmSans, archivo } from '@/lib/fonts'
import MutualConnections from './MutualConnections'

// Memoized Contact Card Component
const ContactCard = memo(({
  contact,
  index,
  isSelected,
  contactIdToJobs,
  contactNameMap,
  onClick,
  onEdit,
  onDelete,
  onMutualConnectionClick,
  onCreateReminder,
  onSnooze
}: {
  contact: Contact
  index: number
  isSelected: boolean
  contactIdToJobs: Record<string, any[]>
  contactNameMap: Map<string, Contact>
  onClick: (id: string) => void
  onEdit: (contact: Contact) => void
  onDelete: (id: string) => void
  onMutualConnectionClick: (connectionName: string) => void
  onCreateReminder: (contact: Contact) => void
  onSnooze: (contact: Contact) => void
}) => {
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

  return (
    <div
      className={`bg-white border-2 p-3 cursor-pointer transition-all duration-200 animate-slide-up relative rounded-xl shadow-sm group ${
        isSelected
          ? 'border-slate-900 bg-slate-50 shadow-md translate-y-0'
          : 'border-slate-200 hover:shadow-lg hover:border-slate-300 hover:-translate-y-1'
      } ${dmSans.className}`}
      style={{
        animationDelay: `${index * 30}ms`,
        borderLeft: isSelected ? '4px solid #0f172a' : undefined
      }}
      onClick={() => onClick(contact.id)}
    >
      {/* Header with name and actions */}
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center space-x-2 flex-1 min-w-0">
          <div className="w-8 h-8 bg-slate-900 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm group-hover:bg-indigo-600 transition-colors duration-200">
            <User className="w-4 h-4 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className={`text-sm font-bold text-slate-900 truncate ${archivo.className}`}>{contact.name}</h3>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-1">
          <button
            onClick={(e) => {
              e.stopPropagation()
              onCreateReminder(contact)
            }}
            className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-all duration-200"
            title="Create reminder"
          >
            <Bell className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onSnooze(contact)
            }}
            className={`p-1 rounded transition-all duration-200 ${
              contact.followup_snoozed_until && new Date(contact.followup_snoozed_until) > new Date()
                ? 'text-amber-500 hover:text-amber-600 hover:bg-amber-50'
                : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
            }`}
            title={contact.followup_snoozed_until && new Date(contact.followup_snoozed_until) > new Date() ? 'Snooze active — click to manage' : 'Snooze auto-follow-ups'}
          >
            <Clock className="w-3 h-3" />
          </button>
          <button
            onClick={async (e) => {
              e.stopPropagation()
              onEdit(contact)
            }}
            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all duration-200"
            title="Edit contact"
          >
            <Edit className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(contact.id)
            }}
            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all duration-200"
            title="Delete contact"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Company - Condensed */}
      {contact.company && (
        <div className="flex items-center space-x-1 text-slate-600 mb-1">
          <Building className="w-3 h-3 flex-shrink-0 text-slate-400" />
          <p className="text-xs truncate">{contact.company}</p>
        </div>
      )}

      {/* Job Title - Condensed */}
      {contact.job_title && (
        <div className="flex items-center space-x-1 text-slate-600 mb-1">
          <Briefcase className="w-3 h-3 flex-shrink-0 text-slate-400" />
          <p className="text-xs truncate">{contact.job_title}</p>
        </div>
      )}

      {/* LinkedIn - Clickable if populated */}
      {contact.linkedin_url && (
        <div className="flex items-center space-x-1 text-xs text-slate-500 mb-1">
          <Linkedin className="w-3 h-3 text-slate-400" />
          <a 
            href={contact.linkedin_url} 
            target="_blank" 
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-blue-600 hover:text-blue-800 hover:underline truncate"
          >
            LinkedIn Profile
          </a>
        </div>
      )}

      {/* Notes Preview - Condensed */}
      {contact.notes && (
        <div className="bg-slate-50 rounded p-2 border border-slate-100 mb-2">
          <p className="text-xs text-slate-700 line-clamp-2">{contact.notes}</p>
        </div>
      )}

      {/* Contact Details - Condensed */}
      <div className="space-y-1 mb-2">
        {contact.email && (
          <div className="flex items-center space-x-1 text-xs text-slate-500">
            <Mail className="w-3 h-3 text-slate-400" />
            <span className="truncate">{contact.email}</span>
          </div>
        )}
        {contact.phone && (
          <div className="flex items-center space-x-1 text-xs text-slate-500">
            <Phone className="w-3 h-3 text-slate-400" />
            <span>{contact.phone}</span>
          </div>
        )}
      </div>

      {/* Education - Condensed */}
      {formatEducation(contact) && (
        <div className="flex items-center space-x-1 text-xs text-slate-500 mb-2">
          <GraduationCap className="w-3 h-3 flex-shrink-0 text-slate-400" />
          <p className="truncate">{formatEducation(contact)}</p>
        </div>
      )}

      {/* Mutual Connections - Ultra Compact */}
      {contact.mutual_connections && contact.mutual_connections.length > 0 && (
        <div className="mb-2">
          <div className="flex items-center space-x-1 mb-1">
            <Network className="w-3 h-3 text-slate-400" />
            <span className="text-xs text-slate-500">
              {contact.mutual_connections.length} mutual
            </span>
          </div>
          <MutualConnections
            connections={contact.mutual_connections}
            contactNameMap={contactNameMap}
            onConnectionClick={onMutualConnectionClick}
          />
        </div>
      )}

      {/* Linked Jobs - Count Badge only */}
      {contactIdToJobs[contact.id] && contactIdToJobs[contact.id].length > 0 && (
        <div className="mb-2">
          <div className="inline-flex items-center gap-2 px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs border border-blue-200">
            <Briefcase className="w-3 h-3" />
            <span>{contactIdToJobs[contact.id].length} linked job{contactIdToJobs[contact.id].length > 1 ? 's' : ''}</span>
          </div>
        </div>
      )}

      {/* Selected Indicator */}
      {isSelected && (
        <div className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full animate-pulse">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping absolute"></div>
        </div>
      )}
    </div>
  )
})
ContactCard.displayName = 'ContactCard'

export default ContactCard
