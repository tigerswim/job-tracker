'use client'

import { TrendingUp, type LucideIcon } from 'lucide-react'

/* ------------------------------ Stats card UI ------------------------------ */

interface StatsCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  trend?: { value: number; isPositive: boolean }
  color: string
}

function StatsCard({ title, value, subtitle, icon: Icon, trend, color }: StatsCardProps) {
  return (
    <div className="bg-white/60 backdrop-blur-sm rounded-xl border-2 border-slate-200 shadow-sm p-4 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group">
      <div className="flex items-center justify-between mb-2">
        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center shadow-sm group-hover:shadow-md transition-all duration-200`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        {trend && (
          <div
            className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
              trend.isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            <TrendingUp className={`w-3 h-3 ${trend.isPositive ? '' : 'rotate-180'}`} />
            <span>{Math.abs(trend.value)}%</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="text-2xl font-bold text-slate-800">{value}</div>
        <div className="text-sm font-medium text-slate-600">{title}</div>
        {subtitle && <div className="text-xs text-slate-500">{subtitle}</div>}
      </div>
    </div>
  )
}

export default StatsCard
