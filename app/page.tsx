'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { LanguageProvider, LanguageToggle, useLanguage } from './sections/LanguageProvider'
import Sidebar from './sections/Sidebar'
import DashboardSection from './sections/DashboardSection'
import GoalsPlansSection from './sections/GoalsPlansSection'
import TaskBoardSection from './sections/TaskBoardSection'
import DoItNowSection from './sections/DoItNowSection'
import AIStudioSection from './sections/AIStudioSection'
import KnowledgeBaseSection from './sections/KnowledgeBaseSection'
import MeetingsSection from './sections/MeetingsSection'
import AnalyticsSection from './sections/AnalyticsSection'
import VoiceAssistant from './sections/VoiceAssistant'

// --- Types ---
interface Goal { id: string; title: string; description: string; status: 'active' | 'completed' | 'archived'; createdAt: string }
interface Milestone { title: string; description: string; order: number; tasks: { title: string; description: string; priority: string; energy_level: string; time_estimate: number; order: number }[] }
interface Plan { id: string; goalId: string; title: string; summary: string; milestones: Milestone[]; createdAt: string }
interface Task { id: string; planId: string; title: string; description: string; status: string; priority: string; energyLevel: string; timeEstimate: number; order: number; createdAt: string; dueDate?: string; completedAt?: string; proof?: any }
interface Meeting { id: string; transcript: string; summary: string; keyDecisions: string[]; actionItems: { title: string; owner: string; deadline: string; priority: string }[]; followUps: string[]; durationIndicator: string; createdAt: string }
interface StudioOutput { id: string; type: string; prompt: string; content: string; fileUrl?: string; createdAt: string; title?: string; sections?: { heading: string; body: string }[]; researchSummary?: string; wordCount?: number }

// --- localStorage helpers ---
function loadJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
function saveJSON(key: string, data: any) {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(key, JSON.stringify(data)) } catch {}
}

// --- Agent info ---
const AGENTS = [
  { id: '69ccdcea819e9badc13ccebf', name: 'Execution Planner', purpose: 'Generates structured plans from goals' },
  { id: '69ccdceb75235fea759ef3fc', name: 'Stuck Coach', purpose: 'Helps overcome task blockers' },
  { id: '69ccdd01850bf387b82fa8a3', name: 'Studio Coordinator', purpose: 'Creates reports, presentations, summaries' },
  { id: '69ccdd0296a2f8ecfb5d135f', name: 'Knowledge Q&A', purpose: 'Answers questions from uploaded documents' },
  { id: '69ccdceb75235fea759ef3fe', name: 'Reflection Agent', purpose: 'Analyzes task completion patterns' },
  { id: '69ccdcecf1edc52a32fa950c', name: 'Meeting Agent', purpose: 'Extracts summaries and actions from transcripts' },
]

// --- Sample data ---
function getSampleGoals(): Goal[] {
  return [
    { id: 's1', title: 'Launch MVP Product', description: 'Ship the minimum viable product by end of quarter', status: 'active', createdAt: new Date().toISOString() },
    { id: 's2', title: 'Learn Machine Learning', description: 'Complete online ML course and build a project', status: 'active', createdAt: new Date().toISOString() },
  ]
}
function getSampleTasks(): Task[] {
  return [
    { id: 'st1', planId: 's1', title: 'Write user stories', description: 'Document 10 core user stories', status: 'todo', priority: 'high', energyLevel: 'high', timeEstimate: 60, order: 1, createdAt: new Date().toISOString() },
    { id: 'st2', planId: 's1', title: 'Design wireframes', description: 'Create wireframes for main flows', status: 'in-progress', priority: 'high', energyLevel: 'medium', timeEstimate: 90, order: 2, createdAt: new Date().toISOString() },
    { id: 'st3', planId: 's1', title: 'Set up CI/CD', description: 'Configure deployment pipeline', status: 'done', priority: 'medium', energyLevel: 'low', timeEstimate: 45, order: 3, createdAt: new Date().toISOString(), completedAt: new Date().toISOString() },
    { id: 'st4', planId: 's2', title: 'Complete Python basics', description: 'Finish Python refresher module', status: 'done', priority: 'medium', energyLevel: 'medium', timeEstimate: 120, order: 1, createdAt: new Date().toISOString(), completedAt: new Date().toISOString() },
    { id: 'st5', planId: 's2', title: 'Linear regression project', description: 'Build a simple prediction model', status: 'todo', priority: 'high', energyLevel: 'high', timeEstimate: 180, order: 2, createdAt: new Date().toISOString() },
  ]
}
function getSamplePlans(): Plan[] {
  return [{ id: 'sp1', goalId: 's1', title: 'MVP Launch Plan', summary: 'A structured 4-week plan to ship the MVP', milestones: [{ title: 'Requirements', description: 'Gather requirements', order: 1, tasks: [{ title: 'Write user stories', description: 'Document user stories', priority: 'high', energy_level: 'high', time_estimate: 60, order: 1 }] }], createdAt: new Date().toISOString() }]
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: React.ReactNode }) { super(props); this.state = { hasError: false, error: '' } }
  static getDerivedStateFromError(error: Error) { return { hasError: true, error: error.message } }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-indigo-500 text-white rounded-lg text-sm hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-500/20">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function AppContent() {
  const { language } = useLanguage()
  const [activeSection, setActiveSection] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Data state
  const [goals, setGoals] = useState<Goal[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [studioOutputs, setStudioOutputs] = useState<StudioOutput[]>([])
  const [xp, setXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const [focusMinutes, setFocusMinutes] = useState(0)
  const [focusTask, setFocusTask] = useState<Task | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    setGoals(loadJSON('sb_goals', []))
    setPlans(loadJSON('sb_plans', []))
    setTasks(loadJSON('sb_tasks', []))
    setMeetings(loadJSON('sb_meetings', []))
    setStudioOutputs(loadJSON('sb_studio', []))
    setXp(loadJSON('sb_xp', 0))
    setStreak(loadJSON('sb_streak', 0))
    setFocusMinutes(loadJSON('sb_focus_mins', 0))
  }, [])

  // Save to localStorage on changes
  useEffect(() => { saveJSON('sb_goals', goals) }, [goals])
  useEffect(() => { saveJSON('sb_plans', plans) }, [plans])
  useEffect(() => { saveJSON('sb_tasks', tasks) }, [tasks])
  useEffect(() => { saveJSON('sb_meetings', meetings) }, [meetings])
  useEffect(() => { saveJSON('sb_studio', studioOutputs) }, [studioOutputs])
  useEffect(() => { saveJSON('sb_xp', xp) }, [xp])
  useEffect(() => { saveJSON('sb_streak', streak) }, [streak])
  useEffect(() => { saveJSON('sb_focus_mins', focusMinutes) }, [focusMinutes])

  // Sample mode toggle
  useEffect(() => {
    if (sampleMode) {
      if (goals.length === 0) setGoals(getSampleGoals())
      if (tasks.length === 0) setTasks(getSampleTasks())
      if (plans.length === 0) setPlans(getSamplePlans())
    }
  }, [sampleMode])

  // Handlers
  const handleAddGoal = useCallback((g: Goal) => setGoals(prev => [...prev, g]), [])
  const handleUpdateGoal = useCallback((g: Goal) => setGoals(prev => prev.map(x => x.id === g.id ? g : x)), [])
  const handleDeleteGoal = useCallback((id: string) => setGoals(prev => prev.filter(x => x.id !== id)), [])
  const handleAddPlan = useCallback((p: Plan) => setPlans(prev => { const filtered = prev.filter(x => x.goalId !== p.goalId); return [...filtered, p] }), [])
  const handleAddTasks = useCallback((newTasks: Task[]) => setTasks(prev => [...prev, ...newTasks]), [])
  const handleUpdateTask = useCallback((t: Task) => setTasks(prev => prev.map(x => x.id === t.id ? t : x)), [])
  const handleAddMeeting = useCallback((m: Meeting) => setMeetings(prev => [...prev, m]), [])
  const handleAddStudioOutput = useCallback((o: StudioOutput) => setStudioOutputs(prev => [...prev, o]), [])
  const handleAddXP = useCallback((amount: number) => {
    setXp(prev => prev + amount)
    setStreak(prev => prev + 1)
  }, [])
  const handleCompleteTask = useCallback((t: Task) => {
    setTasks(prev => prev.map(x => x.id === t.id ? { ...x, status: 'done', completedAt: new Date().toISOString() } : x))
    setFocusMinutes(prev => prev + (t.timeEstimate || 25))
  }, [])
  const handleStartFocus = useCallback((t: Task) => {
    setFocusTask(t)
    setActiveSection('focus')
  }, [])

  // Voice command handler
  const handleVoiceCommand = useCallback((command: string, type: string, payload?: string) => {
    switch (type) {
      case 'create_task': {
        const newTask: Task = {
          id: `vt_${Date.now()}`,
          planId: '',
          title: payload || 'Voice-created task',
          description: `Created via voice command: "${command}"`,
          status: 'todo',
          priority: 'medium',
          energyLevel: 'medium',
          timeEstimate: 30,
          order: tasks.length + 1,
          createdAt: new Date().toISOString(),
        }
        setTasks(prev => [...prev, newTask])
        setActiveSection('tasks')
        break
      }
      case 'show_today':
        setActiveSection('dashboard')
        break
      case 'start_focus': {
        const nextTask = tasks.find(t => t.status === 'todo' || t.status === 'in-progress')
        if (nextTask) {
          setFocusTask(nextTask)
          setActiveSection('focus')
        } else {
          setActiveSection('tasks')
        }
        break
      }
      case 'navigate':
        if (payload) setActiveSection(payload)
        break
    }
  }, [tasks])

  const executionScore = tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100) : 0
  const level = Math.floor(xp / 100) + 1

  const activeAgent = AGENTS.find(a => a.id === activeAgentId)

  return (
    <div className="flex h-screen bg-slate-900 text-white overflow-hidden">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(p => !p)} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="h-12 border-b border-slate-700/50 flex items-center justify-between px-4 bg-slate-900/80 backdrop-blur-xl flex-shrink-0">
          <div className="flex items-center gap-3">
            {activeAgent && (
              <Badge variant="outline" className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 animate-pulse text-xs">
                {activeAgent.name} {language === 'hi' ? 'कार्यरत...' : 'working...'}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4">
            <LanguageToggle />
            <div className="flex items-center gap-2">
              <Label htmlFor="sample" className="text-xs text-slate-400">{language === 'hi' ? 'नमूना डेटा' : 'Sample Data'}</Label>
              <Switch id="sample" checked={sampleMode} onCheckedChange={setSampleMode} />
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          {activeSection === 'dashboard' && (
            <DashboardSection tasks={tasks} executionScore={executionScore} streak={streak} xp={xp} level={level} onNavigate={setActiveSection} sampleMode={sampleMode} />
          )}
          {activeSection === 'goals' && (
            <GoalsPlansSection goals={goals} plans={plans} onAddGoal={handleAddGoal} onUpdateGoal={handleUpdateGoal} onDeleteGoal={handleDeleteGoal} onAddPlan={handleAddPlan} onAddTasks={handleAddTasks} activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} />
          )}
          {activeSection === 'tasks' && (
            <TaskBoardSection tasks={tasks} onUpdateTask={handleUpdateTask} onStartFocus={handleStartFocus} activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} language={language} />
          )}
          {activeSection === 'focus' && (
            <DoItNowSection focusTask={focusTask} onCompleteTask={handleCompleteTask} onExitFocus={() => { setFocusTask(null); setActiveSection('tasks') }} onAddXP={handleAddXP} activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} />
          )}
          {activeSection === 'studio' && (
            <AIStudioSection outputs={studioOutputs} onAddOutput={handleAddStudioOutput} activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} />
          )}
          {activeSection === 'knowledge' && (
            <KnowledgeBaseSection activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} />
          )}
          {activeSection === 'meetings' && (
            <MeetingsSection meetings={meetings} onAddMeeting={handleAddMeeting} onAddTasks={handleAddTasks} activeAgentId={activeAgentId} onSetActiveAgent={setActiveAgentId} />
          )}
          {activeSection === 'analytics' && (
            <AnalyticsSection tasks={tasks} executionScore={executionScore} streak={streak} xp={xp} level={level} focusMinutes={focusMinutes} />
          )}
        </div>

        {/* Agent status bar */}
        <div className="h-10 border-t border-slate-700/50 flex items-center px-4 gap-4 bg-slate-900/80 backdrop-blur-xl flex-shrink-0 overflow-x-auto">
          {AGENTS.map(a => (
            <div key={a.id} className="flex items-center gap-1.5 flex-shrink-0">
              <div className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${activeAgentId === a.id ? 'bg-green-400 animate-pulse shadow-lg shadow-green-400/50' : 'bg-slate-600'}`} />
              <span className="text-xs text-slate-500">{a.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Voice Assistant - floating */}
      <VoiceAssistant onCommand={handleVoiceCommand} language={language} />
    </div>
  )
}

export default function Page() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ErrorBoundary>
  )
}
