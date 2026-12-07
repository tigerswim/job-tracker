'use client'

import { memo } from 'react'
import { dmSans } from '@/lib/fonts'

// Memoized status filter component - V2 Style
const StatusFilter = memo(({
  statusCounts,
  statusFilter,
  onStatusChange
}: {
  statusCounts: Record<string, number>
  statusFilter: string
  onStatusChange: (status: string) => void
}) => (
  <div className={`flex flex-wrap gap-2 bg-slate-50 p-3 rounded-xl border-2 border-slate-200 ${dmSans.className}`}>
    {/* Always show All Jobs first */}
    <button
      onClick={() => onStatusChange('all')}
      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
        statusFilter === 'all'
          ? 'bg-slate-900 text-white shadow-md'
          : 'bg-white text-slate-600 hover:bg-slate-100 border-2 border-slate-200'
      }`}
    >
      All Jobs
      <span className={`text-xs px-2 py-0.5 rounded-md ${
        statusFilter === 'all'
          ? 'bg-white/20 text-white'
          : 'bg-slate-100 text-slate-600'
      }`}>
        {statusCounts.all || 0}
      </span>
    </button>

    {/* Dynamic status buttons based on actual data */}
    {Object.entries(statusCounts)
      .filter(([status, count]) => status !== 'all' && count > 0)
      .sort(([a], [b]) => a.localeCompare(b)) // Sort alphabetically
      .map(([status, count]) => {
        const isActive = statusFilter === status

        return (
          <button
            key={status}
            onClick={() => onStatusChange(status)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
              isActive
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border-2 border-slate-200'
            }`}
          >
            {/* Capitalize first letter for display */}
            {status.charAt(0).toUpperCase() + status.slice(1)}
            <span className={`text-xs px-2 py-0.5 rounded-md ${
              isActive
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}>
              {count}
            </span>
          </button>
        )
      })}
  </div>
))

StatusFilter.displayName = 'StatusFilter'

export default StatusFilter
