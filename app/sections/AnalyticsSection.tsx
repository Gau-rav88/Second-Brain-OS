'use client'

import { FiTrendingUp, FiClock, FiZap, FiCheckCircle } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

interface Task {
  id: string; title: string; status: string; priority: string; timeEstimate: number;
  completedAt?: string; createdAt: string;
}

interface AnalyticsProps {
  tasks: Task[]
  executionScore: number
  streak: number
  xp: number
  level: number
  focusMinutes: number
}

export default function AnalyticsSection({ tasks, executionScore, streak, xp, level, focusMinutes }: AnalyticsProps) {
  const completed = tasks.filter(t => t.status === 'done')
  const total = tasks.length
  const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0

  // Generate daily data for last 7 days
  const dailyData: { label: string; planned: number; done: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().slice(0, 10)
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' })
    const dayTasks = tasks.filter(t => t.createdAt?.slice(0, 10) === dateStr)
    const dayDone = completed.filter(t => t.completedAt?.slice(0, 10) === dateStr)
    dailyData.push({ label: dayLabel, planned: dayTasks.length, done: dayDone.length })
  }

  const maxBar = Math.max(...dailyData.map(d => Math.max(d.planned, d.done)), 1)

  // Score trend (mock based on score)
  const scoreTrend = Array.from({ length: 7 }, (_, i) => Math.max(0, Math.min(100, executionScore - (6 - i) * 5 + Math.floor(Math.random() * 0.001))))

  // Heatmap: last 28 days
  const heatmapData: number[] = []
  for (let i = 27; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().slice(0, 10)
    const count = completed.filter(t => t.completedAt?.slice(0, 10) === dateStr).length
    heatmapData.push(count)
  }

  const heatColor = (count: number) => {
    if (count === 0) return 'bg-slate-800'
    if (count === 1) return 'bg-indigo-900'
    if (count === 2) return 'bg-indigo-700'
    if (count <= 4) return 'bg-indigo-500'
    return 'bg-indigo-400'
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <h2 className="text-2xl font-bold text-white">Analytics</h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-2"><FiCheckCircle size={16} /><span className="text-xs uppercase tracking-wider">Completion Rate</span></div>
              <p className="text-3xl font-bold text-white">{completionRate}%</p>
              <p className="text-xs text-slate-400 mt-1">{completed.length} of {total} tasks</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-2"><FiClock size={16} /><span className="text-xs uppercase tracking-wider">Focus Hours</span></div>
              <p className="text-3xl font-bold text-white">{(focusMinutes / 60).toFixed(1)}</p>
              <p className="text-xs text-slate-400 mt-1">{focusMinutes} minutes total</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-2"><FiTrendingUp size={16} /><span className="text-xs uppercase tracking-wider">Streak</span></div>
              <p className="text-3xl font-bold text-white">{streak} <span className="text-base text-slate-400">days</span></p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-slate-400 mb-2"><FiZap size={16} /><span className="text-xs uppercase tracking-wider">Level</span></div>
              <p className="text-3xl font-bold text-white">{level}</p>
              <p className="text-xs text-slate-400 mt-1">{xp} XP</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader><CardTitle className="text-white text-base">Planned vs Completed</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-end gap-3 h-40">
                {dailyData.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="flex gap-0.5 items-end h-28 w-full">
                      <div className="flex-1 bg-slate-600 rounded-t" style={{ height: `${(d.planned / maxBar) * 100}%`, minHeight: d.planned > 0 ? '4px' : '0' }} />
                      <div className="flex-1 bg-indigo-500 rounded-t" style={{ height: `${(d.done / maxBar) * 100}%`, minHeight: d.done > 0 ? '4px' : '0' }} />
                    </div>
                    <span className="text-xs text-slate-500">{d.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4 mt-3 justify-center">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-slate-600" /><span className="text-xs text-slate-400">Planned</span></div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-indigo-500" /><span className="text-xs text-slate-400">Completed</span></div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader><CardTitle className="text-white text-base">Execution Score Trend</CardTitle></CardHeader>
            <CardContent>
              <div className="h-40 flex items-end gap-1">
                {scoreTrend.map((s, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center">
                    <div className="w-full bg-gradient-to-t from-indigo-600 to-violet-500 rounded-t transition-all" style={{ height: `${s}%`, minHeight: s > 0 ? '4px' : '0' }} />
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-xs text-slate-500">7 days ago</span>
                <span className="text-xs text-slate-500">Today</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader><CardTitle className="text-white text-base">Activity Heatmap (28 days)</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1.5">
              {heatmapData.map((count, i) => (
                <div key={i} className={`aspect-square rounded ${heatColor(count)}`} title={`${count} tasks completed`} />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-3 justify-end">
              <span className="text-xs text-slate-500">Less</span>
              <div className="w-3 h-3 rounded bg-slate-800" />
              <div className="w-3 h-3 rounded bg-indigo-900" />
              <div className="w-3 h-3 rounded bg-indigo-700" />
              <div className="w-3 h-3 rounded bg-indigo-500" />
              <div className="w-3 h-3 rounded bg-indigo-400" />
              <span className="text-xs text-slate-500">More</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  )
}
