'use client'

import { FiTarget, FiZap, FiEdit3, FiTrendingUp, FiClock, FiCheckCircle, FiArrowRight } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'

interface Task {
  id: string; title: string; description: string; status: string; priority: string;
  energyLevel: string; timeEstimate: number; order: number; createdAt: string;
  planId?: string; dueDate?: string; completedAt?: string;
}

interface DashboardProps {
  tasks: Task[]
  executionScore: number
  streak: number
  xp: number
  level: number
  onNavigate: (section: string) => void
  sampleMode: boolean
}

function ScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 40
  const offset = circumference - (score / 100) * circumference
  return (
    <div className="relative w-28 h-28">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="40" fill="none" stroke="#1e293b" strokeWidth="8" />
        <circle cx="50" cy="50" r="40" fill="none" stroke="url(#scoreGrad)" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000 ease-out" />
        <defs>
          <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="50%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-white">{score}</span>
        <span className="text-xs text-slate-400">Score</span>
      </div>
    </div>
  )
}

const priorityColor: Record<string, string> = { high: 'bg-red-500/20 text-red-300 border-red-500/30', medium: 'bg-amber-500/20 text-amber-300 border-amber-500/30', low: 'bg-green-500/20 text-green-300 border-green-500/30' }

export default function DashboardSection({ tasks, executionScore, streak, xp, level, onNavigate, sampleMode }: DashboardProps) {
  const todayTasks = tasks.filter(t => t.status !== 'done').slice(0, 6)
  const completedCount = tasks.filter(t => t.status === 'done').length

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Dashboard</h2>
            <p className="text-slate-400 text-sm mt-1">Your execution overview</p>
          </div>
          <p className="text-sm text-slate-500">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-slate-800/60 border-slate-700/50 col-span-1 shadow-xl shadow-black/10 hover:shadow-2xl hover:shadow-indigo-500/5 transition-all duration-300">
            <CardContent className="p-5 flex flex-col items-center">
              <ScoreRing score={executionScore} />
              <span className="mt-2 text-sm text-slate-300 font-medium">Execution Score</span>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/60 border-slate-700/50 shadow-xl shadow-black/10 hover:shadow-2xl hover:border-slate-600/80 transition-all duration-300 group">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-3">
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <FiTrendingUp size={16} className="text-orange-400" />
                </div>
                <span className="text-xs uppercase tracking-wider font-medium">Streak</span>
              </div>
              <p className="text-3xl font-bold text-white">{streak} <span className="text-base text-slate-400 font-normal">days</span></p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/60 border-slate-700/50 shadow-xl shadow-black/10 hover:shadow-2xl hover:border-slate-600/80 transition-all duration-300 group">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-3">
                <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <FiZap size={16} className="text-yellow-400" />
                </div>
                <span className="text-xs uppercase tracking-wider font-medium">XP</span>
              </div>
              <p className="text-3xl font-bold text-white">{xp}</p>
              <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-full transition-all duration-500" style={{ width: `${(xp % 100)}%` }} />
              </div>
              <p className="text-xs text-slate-400 mt-1.5">Level {level} - {100 - (xp % 100)} XP to next</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/60 border-slate-700/50 shadow-xl shadow-black/10 hover:shadow-2xl hover:border-slate-600/80 transition-all duration-300 group">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-3">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <FiCheckCircle size={16} className="text-green-400" />
                </div>
                <span className="text-xs uppercase tracking-wider font-medium">Completed</span>
              </div>
              <p className="text-3xl font-bold text-white">{completedCount}</p>
              <p className="text-xs text-slate-400 mt-1">of {tasks.length} tasks</p>
            </CardContent>
          </Card>
        </div>

        {/* Today's tasks */}
        <Card className="bg-slate-800/60 border-slate-700/50 shadow-xl shadow-black/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                <FiClock size={14} className="text-indigo-400" />
              </div>
              Today&apos;s Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayTasks.length === 0 ? (
              <div className="text-center py-8">
                <FiCheckCircle size={32} className="text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">{sampleMode ? 'No tasks yet' : 'No pending tasks. Create a goal to generate your plan.'}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {todayTasks.map((task, idx) => (
                  <div key={task.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/40 border border-slate-700/30 hover:border-slate-600/60 hover:bg-slate-900/60 transition-all duration-200 cursor-pointer group" style={{ animationDelay: `${idx * 50}ms` }}>
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full shadow-lg ${task.priority === 'high' ? 'bg-red-400 shadow-red-400/30' : task.priority === 'medium' ? 'bg-amber-400 shadow-amber-400/30' : 'bg-green-400 shadow-green-400/30'}`} />
                      <span className="text-sm text-slate-200 font-medium">{task.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={priorityColor[task.priority] ?? 'border-slate-600 text-slate-400'}>{task.priority}</Badge>
                      <span className="text-xs text-slate-500">{task.timeEstimate}m</span>
                      <FiArrowRight size={12} className="text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-indigo-500/10 to-violet-500/10 border-indigo-500/20 cursor-pointer hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-0.5 transition-all duration-300 group" onClick={() => onNavigate('goals')}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <FiTarget className="text-indigo-400" size={20} />
              </div>
              <div>
                <p className="font-semibold text-white text-sm">New Goal</p>
                <p className="text-xs text-slate-400 mt-0.5">Plan your next objective</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/20 cursor-pointer hover:border-amber-500/40 hover:shadow-xl hover:shadow-amber-500/5 hover:-translate-y-0.5 transition-all duration-300 group" onClick={() => onNavigate('focus')}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <FiZap className="text-amber-400" size={20} />
              </div>
              <div>
                <p className="font-semibold text-white text-sm">Do It Now</p>
                <p className="text-xs text-slate-400 mt-0.5">Start a focus session</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border-emerald-500/20 cursor-pointer hover:border-emerald-500/40 hover:shadow-xl hover:shadow-emerald-500/5 hover:-translate-y-0.5 transition-all duration-300 group" onClick={() => onNavigate('studio')}>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <FiEdit3 className="text-emerald-400" size={20} />
              </div>
              <div>
                <p className="font-semibold text-white text-sm">AI Studio</p>
                <p className="text-xs text-slate-400 mt-0.5">Generate content</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ScrollArea>
  )
}
