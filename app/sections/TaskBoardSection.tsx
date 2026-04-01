'use client'

import { useState } from 'react'
import { FiList, FiGrid, FiAlertCircle, FiLoader, FiX, FiClock, FiPlay } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { callAIAgent } from '@/lib/aiAgent'
import ProofOfCompletion from './ProofOfCompletion'

const STUCK_COACH_ID = '69ccdceb75235fea759ef3fc'

interface ProofData {
  proofImageUrl?: string
  proofText?: string
  proofLink?: string
  verificationStatus: 'none' | 'pending' | 'verified' | 'needs_review'
  verificationScore?: number
}

interface Task {
  id: string; planId: string; title: string; description: string; status: string;
  priority: string; energyLevel: string; timeEstimate: number; order: number; createdAt: string;
  dueDate?: string; completedAt?: string; proof?: ProofData;
}

interface TaskBoardProps {
  tasks: Task[]
  onUpdateTask: (task: Task) => void
  onStartFocus: (task: Task) => void
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
  language?: string
}

const priorityColor: Record<string, string> = { high: 'bg-red-500/20 text-red-300', medium: 'bg-amber-500/20 text-amber-300', low: 'bg-green-500/20 text-green-300' }
const statusColor: Record<string, string> = { todo: 'bg-slate-500/20 text-slate-300', 'in-progress': 'bg-blue-500/20 text-blue-300', done: 'bg-green-500/20 text-green-300' }

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 text-white">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 text-white">{line.slice(3)}</h3>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300">{line}</p>
      })}
    </div>
  )
}

export default function TaskBoardSection({ tasks, onUpdateTask, onStartFocus, activeAgentId, onSetActiveAgent, language = 'en' }: TaskBoardProps) {
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [stuckInput, setStuckInput] = useState('')
  const [stuckResult, setStuckResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const handleStatusChange = (task: Task, newStatus: string) => {
    onUpdateTask({ ...task, status: newStatus, completedAt: newStatus === 'done' ? new Date().toISOString() : undefined })
  }

  const handleStuck = async () => {
    if (!selectedTask) return
    setLoading(true); setStatusMsg(language === 'hi' ? 'आपकी समस्या का विश्लेषण...' : 'Analyzing your blocker...')
    onSetActiveAgent(STUCK_COACH_ID)
    try {
      const result = await callAIAgent(
        `I'm stuck on this task: "${selectedTask.title}". Description: ${selectedTask.description}. Priority: ${selectedTask.priority}. What I've tried: ${stuckInput}`,
        STUCK_COACH_ID
      )
      if (result.success) {
        setStuckResult(result?.response?.result ?? {})
        setStatusMsg('')
      } else { setStatusMsg(language === 'hi' ? 'कोचिंग प्राप्त करने में विफल' : 'Failed to get coaching. Try again.') }
    } catch { setStatusMsg(language === 'hi' ? 'कोच से कनेक्ट करने में त्रुटि' : 'Error connecting to coach.') }
    setLoading(false); onSetActiveAgent(null)
  }

  const handleProofSubmit = (taskId: string, proof: ProofData) => {
    const task = tasks.find(t => t.id === taskId)
    if (task) {
      onUpdateTask({ ...task, proof })
    }
  }

  const columns = ['todo', 'in-progress', 'done']
  const colLabels: Record<string, string> = language === 'hi'
    ? { todo: 'करना है', 'in-progress': 'प्रगति में', done: 'पूर्ण' }
    : { todo: 'To Do', 'in-progress': 'In Progress', done: 'Done' }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-slate-700/50 flex items-center justify-between bg-slate-900/50 backdrop-blur-sm">
        <h2 className="text-lg font-bold text-white">{language === 'hi' ? 'टास्क बोर्ड' : 'Task Board'}</h2>
        <div className="flex items-center gap-2">
          <Button variant={viewMode === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('table')} className={`transition-all duration-200 ${viewMode === 'table' ? 'bg-indigo-500 shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}>
            <FiList size={14} className="mr-1" /> {language === 'hi' ? 'तालिका' : 'Table'}
          </Button>
          <Button variant={viewMode === 'board' ? 'default' : 'ghost'} size="sm" onClick={() => setViewMode('board')} className={`transition-all duration-200 ${viewMode === 'board' ? 'bg-indigo-500 shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}>
            <FiGrid size={14} className="mr-1" /> {language === 'hi' ? 'बोर्ड' : 'Board'}
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        {viewMode === 'table' ? (
          <div className="p-4">
            <div className="rounded-xl border border-slate-700/50 overflow-hidden shadow-xl shadow-black/10">
              <table className="w-full">
                <thead><tr className="bg-slate-800/80 backdrop-blur-sm">
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'कार्य' : 'Task'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'स्थिति' : 'Status'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'प्राथमिकता' : 'Priority'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'ऊर्जा' : 'Energy'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'समय' : 'Time'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'प्रमाण' : 'Proof'}</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider p-3">{language === 'hi' ? 'कार्रवाई' : 'Actions'}</th>
                </tr></thead>
                <tbody>
                  {tasks.length === 0 && <tr><td colSpan={7} className="text-center text-slate-500 py-8 text-sm">{language === 'hi' ? 'अभी कोई कार्य नहीं।' : 'No tasks yet. Generate a plan from Goals.'}</td></tr>}
                  {tasks.map(task => (
                    <tr key={task.id} className="border-t border-slate-700/30 hover:bg-slate-800/40 cursor-pointer transition-colors duration-150" onClick={() => setSelectedTask(task)}>
                      <td className="p-3 text-sm text-slate-200 font-medium">{task.title}</td>
                      <td className="p-3"><Badge variant="outline" className={`${statusColor[task.status] ?? 'text-slate-400'} transition-all duration-200`}>{task.status}</Badge></td>
                      <td className="p-3"><Badge variant="outline" className={priorityColor[task.priority] ?? 'text-slate-400'}>{task.priority}</Badge></td>
                      <td className="p-3 text-sm text-slate-400">{task.energyLevel}</td>
                      <td className="p-3 text-sm text-slate-400">{task.timeEstimate}m</td>
                      <td className="p-3" onClick={e => e.stopPropagation()}>
                        {task.status === 'done' && (
                          <ProofOfCompletion
                            taskId={task.id}
                            taskTitle={task.title}
                            existingProof={task.proof}
                            onProofSubmit={handleProofSubmit}
                            language={language}
                          />
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          {task.status !== 'done' && (
                            <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handleStatusChange(task, task.status === 'todo' ? 'in-progress' : 'done') }} className="text-xs text-slate-400 h-7 hover:text-white transition-colors">
                              {task.status === 'todo' ? (language === 'hi' ? 'शुरू' : 'Start') : (language === 'hi' ? 'पूर्ण' : 'Done')}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-3 gap-4">
            {columns.map(col => (
              <div key={col} className="space-y-2">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-300">{colLabels[col]}</h3>
                  <Badge variant="outline" className="border-slate-600 text-slate-500">{tasks.filter(t => t.status === col).length}</Badge>
                </div>
                {tasks.filter(t => t.status === col).map(task => (
                  <Card key={task.id} className="bg-slate-800/80 border-slate-700/50 cursor-pointer hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-200 hover:-translate-y-0.5" onClick={() => setSelectedTask(task)}>
                    <CardContent className="p-3">
                      <p className="text-sm text-white font-medium mb-2">{task.title}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className={`text-xs ${priorityColor[task.priority] ?? ''}`}>{task.priority}</Badge>
                        <span className="text-xs text-slate-500 flex items-center gap-1"><FiClock size={10} />{task.timeEstimate}m</span>
                        {task.proof?.verificationStatus === 'verified' && (
                          <Badge variant="outline" className="text-xs bg-green-500/20 text-green-300 border-green-500/30">{language === 'hi' ? 'सत्यापित' : 'Verified'}</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <Dialog open={!!selectedTask} onOpenChange={() => { setSelectedTask(null); setStuckResult(null); setStuckInput(''); setStatusMsg('') }}>
        <DialogContent className="bg-slate-800 border-slate-700/50 max-w-lg max-h-[80vh] overflow-y-auto shadow-2xl shadow-black/40">
          <DialogHeader><DialogTitle className="text-white">{selectedTask?.title}</DialogTitle></DialogHeader>
          {selectedTask && (
            <div className="space-y-4">
              <p className="text-sm text-slate-400">{selectedTask.description || (language === 'hi' ? 'कोई विवरण नहीं' : 'No description')}</p>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="outline" className={statusColor[selectedTask.status] ?? ''}>{selectedTask.status}</Badge>
                <Badge variant="outline" className={priorityColor[selectedTask.priority] ?? ''}>{selectedTask.priority}</Badge>
                <span className="text-xs text-slate-500 flex items-center gap-1"><FiClock size={12} />{selectedTask.timeEstimate}m</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                {selectedTask.status !== 'done' && (
                  <>
                    <Button size="sm" onClick={() => { handleStatusChange(selectedTask, selectedTask.status === 'todo' ? 'in-progress' : 'done'); setSelectedTask(null) }} className="bg-indigo-500 hover:bg-indigo-600 shadow-lg shadow-indigo-500/20 transition-all duration-200">
                      {selectedTask.status === 'todo' ? (language === 'hi' ? 'कार्य शुरू करें' : 'Start Task') : (language === 'hi' ? 'पूर्ण चिह्नित करें' : 'Mark Done')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { onStartFocus(selectedTask); setSelectedTask(null) }} className="border-slate-600 text-slate-300 hover:border-indigo-500/50 transition-all duration-200"><FiPlay size={12} className="mr-1" /> {language === 'hi' ? 'फोकस मोड' : 'Focus Mode'}</Button>
                  </>
                )}
                {selectedTask.status === 'done' && (
                  <ProofOfCompletion
                    taskId={selectedTask.id}
                    taskTitle={selectedTask.title}
                    existingProof={selectedTask.proof}
                    onProofSubmit={handleProofSubmit}
                    language={language}
                  />
                )}
              </div>

              <div className="border-t border-slate-700/50 pt-4">
                <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2"><FiAlertCircle size={14} className="text-amber-400" /> {language === 'hi' ? 'अटके? मदद पाएँ' : 'Stuck? Get Help'}</h4>
                <Textarea placeholder={language === 'hi' ? 'आपने क्या प्रयास किया?' : "What have you tried? What's blocking you?"} value={stuckInput} onChange={e => setStuckInput(e.target.value)} className="bg-slate-900 border-slate-600 text-white mb-2 placeholder:text-slate-600" rows={2} />
                <Button size="sm" onClick={handleStuck} disabled={loading} className="bg-amber-500 hover:bg-amber-600 text-black shadow-lg shadow-amber-500/20 transition-all duration-200">
                  {loading ? <><FiLoader className="mr-1 animate-spin" /> {language === 'hi' ? 'विश्लेषण...' : 'Analyzing...'}</> : (language === 'hi' ? 'मुझे मदद चाहिए' : "I'm Stuck")}
                </Button>
                {statusMsg && <p className="mt-2 text-sm text-red-400">{statusMsg}</p>}
              </div>

              {stuckResult && (
                <Card className="bg-slate-900/80 border-slate-700/50 shadow-xl">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-amber-500/20 text-amber-300">{stuckResult?.blocker_type ?? 'Unknown'}</Badge>
                    </div>
                    {stuckResult?.analysis && <div>{renderMarkdown(stuckResult.analysis)}</div>}
                    {Array.isArray(stuckResult?.suggestions) && stuckResult.suggestions.length > 0 && (
                      <div>
                        <h5 className="text-sm font-semibold text-white mb-2">{language === 'hi' ? 'सुझाव' : 'Suggestions'}</h5>
                        {stuckResult.suggestions.map((s: any, i: number) => (
                          <div key={i} className="p-2.5 rounded-lg bg-slate-800/80 mb-1.5 border border-slate-700/30 hover:border-indigo-500/20 transition-colors">
                            <p className="text-sm text-white font-medium">{s?.action ?? ''}</p>
                            <p className="text-xs text-slate-400 mt-0.5">{s?.reasoning ?? ''}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {stuckResult?.should_break_task && Array.isArray(stuckResult?.subtasks) && (
                      <div>
                        <h5 className="text-sm font-semibold text-white mb-1">{language === 'hi' ? 'सुझाए गए उप-कार्य' : 'Suggested Subtasks'}</h5>
                        {stuckResult.subtasks.map((st: any, i: number) => (
                          <div key={i} className="flex justify-between p-1.5 text-sm">
                            <span className="text-slate-300">{st?.title ?? ''}</span>
                            <span className="text-slate-500">{st?.time_estimate ?? 0}m</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {stuckResult?.motivation_message && <p className="text-sm text-indigo-300 italic">{stuckResult.motivation_message}</p>}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
