'use client'

import { useState } from 'react'
import { FiLoader, FiPlus, FiClock, FiCheck, FiChevronRight } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { callAIAgent } from '@/lib/aiAgent'

const MEETING_ID = '69ccdcecf1edc52a32fa950c'

interface MeetingActionItem { title: string; owner: string; deadline: string; priority: string }
interface Meeting { id: string; transcript: string; summary: string; keyDecisions: string[]; actionItems: MeetingActionItem[]; followUps: string[]; durationIndicator: string; createdAt: string }
interface Task { id: string; planId: string; title: string; description: string; status: string; priority: string; energyLevel: string; timeEstimate: number; order: number; createdAt: string }

interface MeetingsProps {
  meetings: Meeting[]
  onAddMeeting: (meeting: Meeting) => void
  onAddTasks: (tasks: Task[]) => void
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 text-white">{line.slice(4)}</h4>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300">{line}</p>
      })}
    </div>
  )
}

export default function MeetingsSection({ meetings, onAddMeeting, onAddTasks, activeAgentId, onSetActiveAgent }: MeetingsProps) {
  const [transcript, setTranscript] = useState('')
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null)
  const [showNew, setShowNew] = useState(true)

  const handleProcess = async () => {
    if (!transcript.trim()) return
    setLoading(true); setStatusMsg('Processing meeting...')
    onSetActiveAgent(MEETING_ID)
    try {
      const result = await callAIAgent(
        `Process this meeting transcript and extract summary, decisions, and action items:\n\n${transcript}`,
        MEETING_ID
      )
      if (result.success) {
        const parsed = result?.response?.result ?? {}
        const meeting: Meeting = {
          id: Date.now().toString(), transcript,
          summary: parsed?.summary ?? '',
          keyDecisions: Array.isArray(parsed?.key_decisions) ? parsed.key_decisions : [],
          actionItems: Array.isArray(parsed?.action_items) ? parsed.action_items.map((a: any) => ({
            title: a?.title ?? '', owner: a?.owner ?? '', deadline: a?.deadline ?? '', priority: a?.priority ?? 'medium'
          })) : [],
          followUps: Array.isArray(parsed?.follow_ups) ? parsed.follow_ups : [],
          durationIndicator: parsed?.meeting_duration_indicator ?? '',
          createdAt: new Date().toISOString()
        }
        onAddMeeting(meeting)
        setSelectedMeeting(meeting)
        setShowNew(false)
        setTranscript('')
        setStatusMsg('Meeting processed!')
      } else { setStatusMsg('Failed to process meeting.') }
    } catch { setStatusMsg('Error processing meeting.') }
    setLoading(false); onSetActiveAgent(null)
    setTimeout(() => setStatusMsg(''), 4000)
  }

  const handleCreateTasks = (meeting: Meeting) => {
    const tasks: Task[] = meeting.actionItems.map((a, i) => ({
      id: `meeting-${meeting.id}-${i}`, planId: 'meeting', title: a.title, description: `Owner: ${a.owner}, Deadline: ${a.deadline}`,
      status: 'todo', priority: a.priority || 'medium', energyLevel: 'medium', timeEstimate: 30, order: i, createdAt: new Date().toISOString()
    }))
    onAddTasks(tasks)
    setStatusMsg('Tasks created from action items!')
    setTimeout(() => setStatusMsg(''), 3000)
  }

  const priorityColor: Record<string, string> = { high: 'bg-red-500/20 text-red-300', medium: 'bg-amber-500/20 text-amber-300', low: 'bg-green-500/20 text-green-300' }

  return (
    <div className="h-full flex">
      <div className="w-64 border-r border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Meetings</h2>
          <Button size="sm" onClick={() => { setShowNew(true); setSelectedMeeting(null) }} className="bg-indigo-500 hover:bg-indigo-600 h-7"><FiPlus size={14} /></Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {meetings.length === 0 && <p className="text-sm text-slate-500 text-center py-8">No meetings processed</p>}
            {meetings.map(m => (
              <button key={m.id} onClick={() => { setSelectedMeeting(m); setShowNew(false) }} className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedMeeting?.id === m.id ? 'bg-indigo-500/15 text-white border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800'}`}>
                <p className="font-medium truncate">{m.summary ? m.summary.slice(0, 50) : 'Meeting'}</p>
                <div className="flex items-center gap-2 mt-1">
                  {m.durationIndicator && <span className="text-xs text-slate-500 flex items-center gap-1"><FiClock size={10} />{m.durationIndicator}</span>}
                  <span className="text-xs text-slate-500">{m.actionItems.length} actions</span>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6">
            {showNew ? (
              <div className="space-y-4 max-w-2xl">
                <h3 className="text-xl font-bold text-white">Process Meeting</h3>
                <p className="text-sm text-slate-400">Paste your meeting transcript below to extract summary, decisions, and action items.</p>
                <Textarea placeholder="Paste meeting transcript here..." value={transcript} onChange={e => setTranscript(e.target.value)} className="bg-slate-900 border-slate-600 text-white min-h-[200px]" rows={10} />
                <Button onClick={handleProcess} disabled={loading || !transcript.trim()} className="bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600">
                  {loading ? <><FiLoader className="mr-2 animate-spin" /> Processing...</> : 'Process Meeting'}
                </Button>
                {statusMsg && <p className={`text-sm ${statusMsg.includes('Failed') || statusMsg.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>{statusMsg}</p>}
              </div>
            ) : selectedMeeting ? (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-xl font-bold text-white">Meeting Summary</h3>
                  {selectedMeeting.durationIndicator && <Badge variant="outline" className="mt-2 border-slate-600 text-slate-400"><FiClock size={12} className="mr-1" /> {selectedMeeting.durationIndicator}</Badge>}
                </div>

                <Card className="bg-slate-800 border-slate-700">
                  <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Summary</CardTitle></CardHeader>
                  <CardContent>{renderMarkdown(selectedMeeting.summary)}</CardContent>
                </Card>

                {selectedMeeting.keyDecisions.length > 0 && (
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Key Decisions</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedMeeting.keyDecisions.map((d, i) => (
                          <li key={i} className="flex items-start gap-2"><FiCheck size={14} className="text-green-400 mt-0.5 flex-shrink-0" /><span className="text-sm text-slate-300">{d}</span></li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {selectedMeeting.actionItems.length > 0 && (
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader className="pb-2 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm text-slate-400">Action Items</CardTitle>
                      <Button size="sm" variant="outline" onClick={() => handleCreateTasks(selectedMeeting)} className="border-slate-600 text-slate-300 h-7 text-xs">Create Tasks</Button>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedMeeting.actionItems.map((a, i) => (
                          <div key={i} className="flex items-start justify-between p-2.5 rounded bg-slate-900/50 border border-slate-700/50">
                            <div className="flex items-start gap-2">
                              <Checkbox className="mt-0.5" />
                              <div>
                                <p className="text-sm text-white">{a.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5">Owner: {a.owner} | Deadline: {a.deadline}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className={priorityColor[a.priority] ?? 'text-slate-400'}>{a.priority}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedMeeting.followUps.length > 0 && (
                  <Card className="bg-slate-800 border-slate-700">
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Follow-ups</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1.5">
                        {selectedMeeting.followUps.map((f, i) => (
                          <li key={i} className="flex items-start gap-2"><FiChevronRight size={12} className="text-indigo-400 mt-0.5" /><span className="text-sm text-slate-300">{f}</span></li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
                {statusMsg && <p className={`text-sm ${statusMsg.includes('Failed') ? 'text-red-400' : 'text-green-400'}`}>{statusMsg}</p>}
              </div>
            ) : null}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
