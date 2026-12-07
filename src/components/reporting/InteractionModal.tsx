'use client'

import { MessageCircle, Calendar, Mail, Phone, Video, Linkedin, Clock } from 'lucide-react'
import { InteractionWithContact } from '@/lib/types/reporting'

interface InteractionModalProps {
  interaction: InteractionWithContact
  onClose: () => void
}

function InteractionModal({ interaction, onClose }: InteractionModalProps) {
  const getInteractionIcon = (type: string) => {
    switch (type) {
      case 'email': return Mail
      case 'phone': return Phone
      case 'video_call': return Video
      case 'linkedin': return Linkedin
      case 'meeting': return Calendar
      default: return MessageCircle
    }
  }
  const Icon = getInteractionIcon(interaction.type)

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl border-2 border-slate-200 shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="bg-gradient-to-br from-emerald-600 to-green-700 px-6 py-4 text-white border-b-2 border-emerald-600">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Interaction Details</h2>
                <p className="text-green-100 text-sm">
                  {interaction.contact?.name} • {interaction.date}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
            >
              ×
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="space-y-6">
            <div>
              <h3 className="flex items-center space-x-2 text-slate-700 font-semibold mb-2">
                <MessageCircle className="w-4 h-4" />
                <span>Summary</span>
              </h3>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <p className="font-medium text-slate-800">{interaction.summary}</p>
              </div>
            </div>

            <div>
              <h3 className="flex items-center space-x-2 text-slate-700 font-semibold mb-2">
                <Clock className="w-4 h-4" />
                <span>Details</span>
              </h3>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-3">
                <div className="flex items-center space-x-2">
                  <Icon className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium">Type:</span>
                  <span className="text-sm capitalize">{interaction.type.replace('_', ' ')}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium">Date:</span>
                  <span className="text-sm">{new Date(interaction.date).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {interaction.notes && (
              <div>
                <h3 className="flex items-center space-x-2 text-slate-700 font-semibold mb-2">
                  <MessageCircle className="w-4 h-4" />
                  <span>Notes</span>
                </h3>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{interaction.notes}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default InteractionModal
