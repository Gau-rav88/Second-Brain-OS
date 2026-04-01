'use client'

import { useState, useEffect, useRef } from 'react'
import { FiPlay, FiPause, FiCheck, FiX, FiLoader, FiSettings } from 'react-icons/fi'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { callAIAgent } from '@/lib/aiAgent'

const REFLECTION_ID = '69ccdceb75235fea759ef3fe'

interface Task {
  id: string; title: string; description: string; status: string; priority: string;
  energyLevel: string; timeEstimate: number; order: number; createdAt: string;
  planId?: string; completedAt?: string;
}

interface DoItNowProps {
  focusTask: Task | null
  onCompleteTask: (task: Task) => void
  onExitFocus: () => void
  onAddXP: (xp: number) => void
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

export default function DoItNowSection({ focusTask, onCompleteTask, onExitFocus, onAddXP, activeAgentId, onSetActiveAgent }: DoItNowProps) {
  const [duration, setDuration] = useState(25)
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [showReflection, setShowReflection] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [reflectionResult, setReflectionResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [showExitWarn, setShowExitWarn] = useState(false)
  const startTimeRef = useRef<number>(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!isRunning) return
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          setIsRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isRunning])

  const startTimer = () => { startTimeRef.current = Date.now(); setIsRunning(true) }
  const pauseTimer = () => { setIsRunning(false) }
  const resetTimer = (mins: number) => { setDuration(mins); setTimeLeft(mins * 60); setIsRunning(false) }

  const handleComplete = () => {
    setIsRunning(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
    setShowReflection(true)
  }

  const handleReflect = async () => {
    if (!focusTask) return
    setLoading(true); setStatusMsg('Reflecting...')
    onSetActiveAgent(REFLECTION_ID)
    const elapsed = startTimeRef.current ? Math.round((Date.now() - startTimeRef.current) / 60000) : duration
    try {
      const result = await callAIAgent(
        `Task completed: "${focusTask.title}". Time taken: ${elapsed} minutes. Estimated: ${focusTask.timeEstimate} min. User feedback: ${feedback || 'No specific feedback'}`,
        REFLECTION_ID
      )
      if (result.success) {
        setReflectionResult(result?.response?.result ?? {})
        onCompleteTask(focusTask)
        onAddXP(25)
        setStatusMsg('')
      } else { setStatusMsg('Reflection failed.') }
    } catch { setStatusMsg('Error connecting to reflection agent.') }
    setLoading(false); onSetActiveAgent(null)
  }

  const handleExit = () => { setShowExitWarn(false); setIsRunning(false); onExitFocus() }

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const progress = 1 - timeLeft / (duration * 60)
  const circumference = 2 * Math.PI * 90
  const offset = circumference * (1 - progress)

  if (!focusTask) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <FiPlay size={48} className="text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-300">No task selected</h3>
          <p className="text-sm text-slate-500 mt-1">Select a task from the Task Board and click Focus Mode</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex items-center justify-center bg-slate-900/80">
      <div className="max-w-md w-full text-center space-y-8 p-6">
        <div>
          <Badge variant="outline" className="bg-indigo-500/20 text-indigo-300 mb-3">{focusTask.priority} priority</Badge>
          <h2 className="text-2xl font-bold text-white">{focusTask.title}</h2>
          {focusTask.description && <p className="text-sm text-slate-400 mt-2">{focusTask.description}</p>}
        </div>

        <div className="relative w-52 h-52 mx-auto">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="90" fill="none" stroke="#1e293b" strokeWidth="8" />
            <circle cx="100" cy="100" r="90" fill="none" stroke="url(#timerGrad)" strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
            <defs><linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#818cf8" /><stop offset="100%" stopColor="#a78bfa" /></linearGradient></defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-mono font-bold text-white">{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
            <span className="text-xs text-slate-400 mt-1">{isRunning ? 'Focus time' : timeLeft === duration * 60 ? 'Ready' : 'Paused'}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => resetTimer(15)} className={`border-slate-600 text-slate-300 ${duration === 15 ? 'bg-slate-700' : ''}`}>15m</Button>
          <Button variant="outline" size="sm" onClick={() => resetTimer(25)} className={`border-slate-600 text-slate-300 ${duration === 25 ? 'bg-slate-700' : ''}`}>25m</Button>
          <Button variant="outline" size="sm" onClick={() => resetTimer(45)} className={`border-slate-600 text-slate-300 ${duration === 45 ? 'bg-slate-700' : ''}`}>45m</Button>
        </div>

        <div className="flex items-center justify-center gap-3">
          {!isRunning ? (
            <Button onClick={startTimer} className="bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 px-8"><FiPlay className="mr-2" /> Start</Button>
          ) : (
            <Button onClick={pauseTimer} variant="outline" className="border-slate-600 text-slate-300 px-8"><FiPause className="mr-2" /> Pause</Button>
          )}
          <Button onClick={handleComplete} className="bg-green-600 hover:bg-green-700 px-8"><FiCheck className="mr-2" /> Complete</Button>
          <Button variant="ghost" onClick={() => setShowExitWarn(true)} className="text-slate-400 hover:text-red-400"><FiX size={18} /></Button>
        </div>
      </div>

      <Dialog open={showExitWarn} onOpenChange={setShowExitWarn}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-sm">
          <DialogHeader><DialogTitle className="text-white">Exit Focus?</DialogTitle></DialogHeader>
          <p className="text-sm text-slate-400">Leaving early won&apos;t count toward your streak.</p>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" onClick={() => setShowExitWarn(false)} className="border-slate-600 text-slate-300 flex-1">Stay</Button>
            <Button onClick={handleExit} className="bg-red-600 hover:bg-red-700 flex-1">Exit</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showReflection} onOpenChange={() => {}}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-white">Reflection</DialogTitle></DialogHeader>
          {!reflectionResult ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-400">Great work completing this task! Share your thoughts:</p>
              <Textarea placeholder="How did it go? Any challenges?" value={feedback} onChange={e => setFeedback(e.target.value)} className="bg-slate-900 border-slate-600 text-white" rows={3} />
              <Button onClick={handleReflect} disabled={loading} className="w-full bg-indigo-500 hover:bg-indigo-600">
                {loading ? <><FiLoader className="mr-2 animate-spin" /> Reflecting...</> : 'Submit Reflection'}
              </Button>
              {statusMsg && <p className="text-sm text-red-400">{statusMsg}</p>}
            </div>
          ) : (
            <div className="space-y-4">
              {reflectionResult?.analysis && <div>{renderMarkdown(reflectionResult.analysis)}</div>}
              {Array.isArray(reflectionResult?.patterns_identified) && reflectionResult.patterns_identified.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-white mb-1">Patterns</h5>
                  {reflectionResult.patterns_identified.map((p: string, i: number) => <p key={i} className="text-sm text-slate-300">- {p}</p>)}
                </div>
              )}
              {Array.isArray(reflectionResult?.improvements) && reflectionResult.improvements.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-white mb-1">Improvements</h5>
                  {reflectionResult.improvements.map((imp: any, i: number) => (
                    <div key={i} className="p-2 rounded bg-slate-900 mb-1"><p className="text-sm text-indigo-300 font-medium">{imp?.area ?? ''}</p><p className="text-xs text-slate-400">{imp?.suggestion ?? ''}</p></div>
                  ))}
                </div>
              )}
              {reflectionResult?.adjusted_estimates && (
                <div className="flex gap-3">
                  <Badge variant="outline" className="bg-blue-500/20 text-blue-300">Time: {reflectionResult.adjusted_estimates?.time_accuracy ?? 'N/A'}</Badge>
                  <Badge variant="outline" className="bg-green-500/20 text-green-300">Energy: {reflectionResult.adjusted_estimates?.energy_match ?? 'N/A'}</Badge>
                </div>
              )}
              {reflectionResult?.encouragement && <p className="text-sm text-indigo-300 italic">{reflectionResult.encouragement}</p>}
              <Button onClick={() => { setShowReflection(false); setReflectionResult(null); setFeedback(''); onExitFocus() }} className="w-full bg-indigo-500 hover:bg-indigo-600">Done</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
