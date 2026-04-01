'use client'

import { FiHome, FiTarget, FiList, FiZap, FiEdit3, FiBook, FiUsers, FiBarChart2, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

interface SidebarProps {
  activeSection: string
  onSectionChange: (section: string) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: FiHome },
  { id: 'goals', label: 'Goals & Plans', icon: FiTarget },
  { id: 'tasks', label: 'Task Board', icon: FiList },
  { id: 'focus', label: 'Do It Now', icon: FiZap },
  { id: 'studio', label: 'AI Studio', icon: FiEdit3 },
  { id: 'knowledge', label: 'Knowledge Base', icon: FiBook },
  { id: 'meetings', label: 'Meetings', icon: FiUsers },
  { id: 'analytics', label: 'Analytics', icon: FiBarChart2 },
]

export default function Sidebar({ activeSection, onSectionChange, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <div className={`h-screen flex flex-col border-r border-slate-700/50 bg-slate-950/80 backdrop-blur-xl transition-all duration-300 ease-in-out ${collapsed ? 'w-16' : 'w-56'}`}>
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
        {!collapsed && (
          <h1 className="text-lg font-bold bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent tracking-tight">
            Second Brain
          </h1>
        )}
        <Button variant="ghost" size="sm" onClick={onToggleCollapse} className="text-slate-400 hover:text-white h-8 w-8 p-0 transition-transform duration-200 hover:scale-110">
          {collapsed ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
        </Button>
      </div>
      <ScrollArea className="flex-1 py-3">
        <nav className="space-y-1 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSectionChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative overflow-hidden ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-indigo-300 shadow-lg shadow-indigo-500/5'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gradient-to-b from-indigo-400 to-violet-400 rounded-r-full" />
                )}
                <Icon size={18} className={`transition-all duration-200 ${isActive ? 'text-indigo-400' : 'group-hover:text-indigo-400/70 group-hover:scale-110'}`} />
                {!collapsed && <span className="transition-all duration-200">{item.label}</span>}
              </button>
            )
          })}
        </nav>
      </ScrollArea>
      <div className="p-3 border-t border-slate-700/50">
        <div className="flex items-center gap-3 px-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-indigo-500/20 ring-2 ring-indigo-500/20">
            U
          </div>
          {!collapsed && <span className="text-sm text-slate-300 font-medium">User</span>}
        </div>
      </div>
    </div>
  )
}
