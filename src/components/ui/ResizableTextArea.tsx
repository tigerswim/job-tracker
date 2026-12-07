'use client'

import type { TextareaHTMLAttributes } from 'react'

type ResizableTextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'style'> & {
  /** Classes for the wrapping div. */
  className?: string
  minHeight?: number
  maxHeight?: number
}

/**
 * Textarea with a starting height of `minHeight` that the user can drag
 * (native `resize-y`) up to `maxHeight`. Pass `readOnly` for display use.
 */
export default function ResizableTextArea({
  className = '',
  minHeight = 100,
  maxHeight = 400,
  ...textareaProps
}: ResizableTextAreaProps) {
  return (
    <div className={className}>
      <textarea
        {...textareaProps}
        className="w-full p-3 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg resize-y focus:outline-none"
        style={{ height: `${minHeight}px`, minHeight: `${minHeight}px`, maxHeight: `${maxHeight}px` }}
      />
    </div>
  )
}
