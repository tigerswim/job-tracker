'use client'

import { memo } from 'react'
import { Plus, Briefcase } from 'lucide-react'

// Memoized loading skeleton
const LoadingSkeleton = memo(() => (
  <div className="space-y-6">
    <div className="glass rounded-xl p-8 text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
      <p className="text-gray-500 mt-4">Loading jobs...</p>
    </div>
  </div>
))

LoadingSkeleton.displayName = 'LoadingSkeleton'

// Memoized error state
const ErrorState = memo(({ 
  error, 
  onRetry, 
  onClearCacheRetry 
}: { 
  error: string
  onRetry: () => void
  onClearCacheRetry: () => void 
}) => (
  <div className="space-y-6">
    <div className="glass rounded-xl p-8 text-center">
      <p className="text-red-500 mb-4">{error}</p>
      <div className="space-x-4">
        <button 
          onClick={onRetry}
          className="btn-primary"
        >
          Retry
        </button>
        <button 
          onClick={onClearCacheRetry}
          className="btn-secondary"
        >
          Clear Cache & Retry
        </button>
      </div>
    </div>
  </div>
))

ErrorState.displayName = 'ErrorState'

// Memoized empty state
const EmptyState = memo(({ 
  hasJobs, 
  onAddJob 
}: { 
  hasJobs: boolean
  onAddJob: () => void 
}) => (
  <div className="text-center py-12 glass rounded-xl">
    <Briefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
    <h3 className="text-lg font-medium text-gray-900 mb-2">
      {!hasJobs ? 'No jobs yet' : 'No matching jobs'}
    </h3>
    <p className="text-gray-500 mb-6">
      {!hasJobs 
        ? "Add your first job application to get started!" 
        : "Try adjusting your search terms or status filter."
      }
    </p>
    {!hasJobs && (
      <button
        onClick={onAddJob}
        className="btn-primary"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add Your First Job
      </button>
    )}
  </div>
))

EmptyState.displayName = 'EmptyState'

export { LoadingSkeleton, ErrorState, EmptyState }
