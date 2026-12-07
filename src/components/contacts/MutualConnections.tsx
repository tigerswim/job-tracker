'use client'

import { useState, useCallback, memo } from 'react'
import { Contact } from '@/lib/supabase'
import { ExternalLink, ChevronUp, ChevronDown } from 'lucide-react'

// Compact MutualConnections Component (memoized)
interface MutualConnectionsProps {
  connections: string[]
  contactNameMap: Map<string, Contact>
  onConnectionClick: (connectionName: string) => void
  stopPropagation?: boolean
}

const MutualConnections = memo(({ connections, contactNameMap, onConnectionClick, stopPropagation = true }: MutualConnectionsProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const maxInitialDisplay = 2

  const isContactInSystem = useCallback((connectionName: string | null | undefined): Contact | null => {
    const safeName = (connectionName || '').toLowerCase().trim()
    return contactNameMap.get(safeName) || null
  }, [contactNameMap])

  const handleConnectionClick = useCallback((e: React.MouseEvent, connectionName: string) => {
    if (stopPropagation) {
      e.stopPropagation()
    }
    const existingContact = isContactInSystem(connectionName)
    if (existingContact) {
      onConnectionClick(connectionName)
    }
  }, [stopPropagation, isContactInSystem, onConnectionClick])

  const handleExpandClick = useCallback((e: React.MouseEvent) => {
    if (stopPropagation) {
      e.stopPropagation()
    }
    setIsExpanded(!isExpanded)
  }, [stopPropagation, isExpanded])

  if (!connections || connections.length === 0) return null

  const initialConnections = connections.slice(0, maxInitialDisplay)
  const remainingConnections = connections.slice(maxInitialDisplay)
  const displayConnections = isExpanded ? connections : initialConnections

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-1">
        {displayConnections.map((connection, idx) => {
          const existingContact = isContactInSystem(connection)
          return (
            <span
              key={idx}
              onClick={(e) => handleConnectionClick(e, connection)}
              className={`px-1.5 py-0.5 rounded text-xs transition-all duration-200 ${
                existingContact
                  ? 'bg-blue-100 text-blue-700 border border-blue-300 cursor-pointer hover:bg-blue-200 font-medium'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title={existingContact ? 'Click to view contact details' : connection}
            >
              {connection.length > 12 ? connection.substring(0, 12) + '...' : connection}
              {existingContact && (
                <ExternalLink className="w-2 h-2 inline ml-0.5" />
              )}
            </span>
          )
        })}
        
        {/* Expansion/Collapse Button */}
        {remainingConnections.length > 0 && (
          <button
            onClick={handleExpandClick}
            className="px-1.5 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs transition-all duration-200 flex items-center space-x-1"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-2 h-2" />
                <span>less</span>
              </>
            ) : (
              <>
                <span>+{remainingConnections.length}</span>
                <ChevronDown className="w-2 h-2" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
})
MutualConnections.displayName = 'MutualConnections'

export default MutualConnections
