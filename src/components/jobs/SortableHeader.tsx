'use client'

import { useCallback, memo } from 'react'
import { ChevronDown, ChevronUp, ArrowUpDown } from 'lucide-react'
import { SortField, SortConfig } from '@/components/jobs/types'

// Sortable header component
const SortableHeader = memo(({ 
  field, 
  label, 
  sortConfig, 
  onSort, 
  className = "" 
}: {
  field: SortField
  label: string
  sortConfig: SortConfig
  onSort: (field: SortField) => void
  className?: string
}) => {
  const isActive = sortConfig.field === field
  const direction = isActive ? sortConfig.direction : null

  const handleClick = useCallback(() => {
    onSort(field)
  }, [field, onSort])

  return (
    <th 
      className={`px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100/50 transition-colors select-none ${className}`}
      onClick={handleClick}
    >
      <div className="flex items-center space-x-1 group">
        <span>{label}</span>
        <div className="flex flex-col">
          {direction === 'asc' ? (
            <ChevronUp className="w-3 h-3 text-blue-600" />
          ) : direction === 'desc' ? (
            <ChevronDown className="w-3 h-3 text-blue-600" />
          ) : (
            <ArrowUpDown className="w-3 h-3 text-gray-300 group-hover:text-gray-400" />
          )}
        </div>
      </div>
    </th>
  )
})

SortableHeader.displayName = 'SortableHeader'

export default SortableHeader
