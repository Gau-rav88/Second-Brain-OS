'use client'

import { useState } from 'react'
import { FiPlus, FiChevronDown, FiChevronRight, FiLoader, FiTrash2, FiArchive, FiTarget } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { callAIAgent } from '@/lib/aiAgent'

const PLANNER_ID = '69ccdcea819e9badc13ccebf'

interface Goal { id: string; title: string; description: string; status: 'active' | 'completed' | 'archived'; createdAt: string }
interface Milestone { title: string; description: string; order: number; tasks: PlanTask[] }
interface PlanTask { title: string; description: string; priority: string; energy_level: string; time_estimate: number; order: number }
interface Plan { id: string; goalId: string; title: string; summary: string; milestones: Milestone[]; createdAt: string }
interface Task { id: string; planId: string; title: string; description: string; status: string; priority: string; energyLevel: string; timeEstimate: number; order: number; createdAt: string }

interface GoalsPlansProps {
  goals: Goal[]
  plans: Plan[]
  onAddGoal: (goal: Goal) => void
  onUpdateGoal: (goal: Goal) => void
  onDeleteGoal: (id: string) => void
  onAddPlan: (plan: Plan) => void
  onAddTasks: (tasks: Task[]) => void
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
}

export default function GoalsPlansSection({ goals, plans, onAddGoal, onUpdateGoal, onDeleteGoal, onAddPlan, onAddTasks, activeAgentId, onSetActiveAgent }: GoalsPlansProps) {
  const [showModal, setShowModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'active' | 'completed' | 'archived'>('active')
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({})
  const [generating, setGenerating] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const filteredGoals = goals.filter(g => g.status === filter)
  const selectedGoal = goals.find(g => g.id === selectedGoalId)
  const selectedPlan = plans.find(p => p.goalId === selectedGoalId)

  const handleCreateGoal = () => {
    if (!newTitle.trim()) return
    const goal: Goal = { id: Date.now().toString(), title: newTitle.trim(), description: newDesc.trim(), status: 'active', createdAt: new Date().toISOString() }
    onAddGoal(goal)
    setNewTitle(''); setNewDesc(''); setShowModal(false)
    setSelectedGoalId(goal.id)
  }

  const handleGeneratePlan = async () => {
    if (!selectedGoal) return
    setGenerating(true); setStatusMsg('Generating plan...')
    onSetActiveAgent(PLANNER_ID)
    try {
      const result = await callAIAgent(`Generate an execution plan for this goal: ${selectedGoal.title}. Description: ${selectedGoal.description}`, PLANNER_ID)
      if (result.success) {
        const parsed = result?.response?.result ?? {}
        const milestones: Milestone[] = Array.isArray(parsed?.milestones) ? parsed.milestones.map((m: any) => ({
          title: m?.title ?? 'Milestone', description: m?.description ?? '', order: m?.order ?? 0,
          tasks: Array.isArray(m?.tasks) ? m.tasks.map((t: any) => ({
            title: t?.title ?? 'Task', description: t?.description ?? '', priority: t?.priority ?? 'medium',
            energy_level: t?.energy_level ?? 'medium', time_estimate: t?.time_estimate ?? 30, order: t?.order ?? 0
          })) : []
        })) : []
        const plan: Plan = { id: Date.now().toString(), goalId: selectedGoal.id, title: parsed?.plan_title ?? 'Plan', summary: parsed?.summary ?? '', milestones, createdAt: new Date().toISOString() }
        onAddPlan(plan)
        const allTasks: Task[] = milestones.flatMap((m, mi) =>
          m.tasks.map((t, ti) => ({
            id: `${Date.now()}-${mi}-${ti}`, planId: plan.id, title: t.title, description: t.description,
            status: 'todo', priority: t.priority, energyLevel: t.energy_level, timeEstimate: t.time_estimate,
            order: t.order, createdAt: new Date().toISOString()
          }))
        )
        onAddTasks(allTasks)
        setStatusMsg('Plan generated successfully!')
      } else { setStatusMsg('Failed to generate plan. Please try again.') }
    } catch { setStatusMsg('Error generating plan.') }
    setGenerating(false); onSetActiveAgent(null)
    setTimeout(() => setStatusMsg(''), 4000)
  }

  const toggleMilestone = (key: string) => setExpandedMilestones(prev => ({ ...prev, [key]: !prev[key] }))

  const priorityColor: Record<string, string> = { high: 'bg-red-500/20 text-red-300', medium: 'bg-amber-500/20 text-amber-300', low: 'bg-green-500/20 text-green-300' }
  const energyColor: Record<string, string> = { high: 'bg-orange-500/20 text-orange-300', medium: 'bg-blue-500/20 text-blue-300', low: 'bg-green-500/20 text-green-300' }

  return (
    <div className="h-full flex">
      <div className="w-72 border-r border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-white">Goals</h2>
            <Button size="sm" onClick={() => setShowModal(true)} className="bg-indigo-500 hover:bg-indigo-600 h-8"><FiPlus size={14} className="mr-1" /> New</Button>
          </div>
          <div className="flex gap-1">
            {(['active', 'completed', 'archived'] as const).map(s => (
              <button key={s} onClick={() => setFilter(s)} className={`text-xs px-2 py-1 rounded ${filter === s ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:text-white'}`}>{s}</button>
            ))}
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {filteredGoals.length === 0 && <p className="text-slate-500 text-sm text-center py-8">No {filter} goals</p>}
            {filteredGoals.map(goal => (
              <button key={goal.id} onClick={() => setSelectedGoalId(goal.id)} className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedGoalId === goal.id ? 'bg-indigo-500/15 text-white border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800'}`}>
                <p className="font-medium truncate">{goal.title}</p>
                <p className="text-xs text-slate-500 mt-1 truncate">{goal.description || 'No description'}</p>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6">
            {!selectedGoal ? (
              <div className="flex flex-col items-center justify-center h-96 text-center">
                <FiTarget size={48} className="text-slate-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-300">Select or create a goal</h3>
                <p className="text-sm text-slate-500 mt-1">Choose a goal from the sidebar to view its plan</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-white">{selectedGoal.title}</h2>
                    {selectedGoal.description && <p className="text-slate-400 mt-1">{selectedGoal.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    {selectedGoal.status === 'active' && (
                      <Button variant="outline" size="sm" onClick={() => onUpdateGoal({ ...selectedGoal, status: 'completed' })} className="border-slate-600 text-slate-300">Complete</Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => onUpdateGoal({ ...selectedGoal, status: 'archived' })} className="text-slate-400"><FiArchive size={14} /></Button>
                    <Button variant="ghost" size="sm" onClick={() => { onDeleteGoal(selectedGoal.id); setSelectedGoalId(null) }} className="text-red-400"><FiTrash2 size={14} /></Button>
                  </div>
                </div>

                {!selectedPlan ? (
                  <Card className="bg-slate-800 border-slate-700 border-dashed">
                    <CardContent className="p-8 text-center">
                      <p className="text-slate-400 mb-4">No plan generated yet for this goal</p>
                      <Button onClick={handleGeneratePlan} disabled={generating} className="bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600">
                        {generating ? <><FiLoader className="mr-2 animate-spin" /> Generating...</> : 'Generate Plan'}
                      </Button>
                      {statusMsg && <p className={`mt-3 text-sm ${statusMsg.includes('Failed') || statusMsg.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>{statusMsg}</p>}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <Card className="bg-slate-800 border-slate-700">
                      <CardContent className="p-4">
                        <h3 className="text-sm font-semibold text-indigo-300 mb-1">{selectedPlan.title}</h3>
                        <p className="text-sm text-slate-400">{selectedPlan.summary}</p>
                      </CardContent>
                    </Card>
                    {statusMsg && <p className={`text-sm ${statusMsg.includes('Failed') || statusMsg.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>{statusMsg}</p>}
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-white">Milestones</h3>
                      <Button size="sm" variant="outline" onClick={handleGeneratePlan} disabled={generating} className="border-slate-600 text-slate-300">
                        {generating ? <FiLoader className="animate-spin" /> : 'Regenerate'}
                      </Button>
                    </div>
                    {Array.isArray(selectedPlan?.milestones) && selectedPlan.milestones.map((ms, mi) => {
                      const key = `${selectedPlan.id}-${mi}`
                      const isOpen = expandedMilestones[key] !== false
                      return (
                        <Card key={key} className="bg-slate-800/50 border-slate-700">
                          <button onClick={() => toggleMilestone(key)} className="w-full flex items-center justify-between p-4 text-left">
                            <div className="flex items-center gap-3">
                              {isOpen ? <FiChevronDown className="text-slate-400" /> : <FiChevronRight className="text-slate-400" />}
                              <div>
                                <span className="text-xs text-indigo-400 font-medium">Milestone {ms.order || mi + 1}</span>
                                <p className="text-white font-medium">{ms.title}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className="border-slate-600 text-slate-400">{Array.isArray(ms?.tasks) ? ms.tasks.length : 0} tasks</Badge>
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4">
                              {ms.description && <p className="text-sm text-slate-400 mb-3 ml-7">{ms.description}</p>}
                              <div className="space-y-2 ml-7">
                                {Array.isArray(ms?.tasks) && ms.tasks.map((t, ti) => (
                                  <div key={ti} className="flex items-center justify-between p-2.5 rounded bg-slate-900/50 border border-slate-700/50">
                                    <span className="text-sm text-slate-200">{t.title}</span>
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className={priorityColor[t.priority] ?? 'text-slate-400'}>{t.priority}</Badge>
                                      <Badge variant="outline" className={energyColor[t.energy_level] ?? 'text-slate-400'}>{t.energy_level}</Badge>
                                      <span className="text-xs text-slate-500">{t.time_estimate}m</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </Card>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader><DialogTitle className="text-white">New Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Goal title" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="bg-slate-900 border-slate-600 text-white" />
            <Textarea placeholder="Description (optional)" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="bg-slate-900 border-slate-600 text-white" rows={3} />
            <Button onClick={handleCreateGoal} disabled={!newTitle.trim()} className="w-full bg-indigo-500 hover:bg-indigo-600">Create Goal</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
