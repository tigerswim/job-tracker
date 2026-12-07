export type SortField = 'job_title' | 'company' | 'status' | 'location' | 'salary' | 'created_at' | 'updated_at'
export type SortDirection = 'asc' | 'desc'

export interface SortConfig {
  field: SortField | null
  direction: SortDirection
}
