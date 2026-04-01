'use client'

import { useState } from 'react'
import { FiLoader, FiDownload, FiFileText, FiMonitor, FiAlignLeft } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { callAIAgent } from '@/lib/aiAgent'

const STUDIO_ID = '69ccdd01850bf387b82fa8a3'

interface StudioOutput {
  id: string; type: string; prompt: string; content: string; fileUrl?: string; createdAt: string
  title?: string; sections?: { heading: string; body: string }[]; researchSummary?: string; wordCount?: number
}

interface AIStudioProps {
  outputs: StudioOutput[]
  onAddOutput: (output: StudioOutput) => void
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-white">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-white">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-slate-300">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-slate-300">{line}</p>
      })}
    </div>
  )
}

const TYPES = [
  { id: 'report', label: 'Report', icon: FiFileText },
  { id: 'presentation', label: 'Presentation', icon: FiMonitor },
  { id: 'summary', label: 'Summary', icon: FiAlignLeft },
]

export default function AIStudioSection({ outputs, onAddOutput, activeAgentId, onSetActiveAgent }: AIStudioProps) {
  const [contentType, setContentType] = useState('report')
  const [inputText, setInputText] = useState('')
  const [urlInput, setUrlInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [currentOutput, setCurrentOutput] = useState<StudioOutput | null>(null)

  const handleGenerate = async () => {
    if (!inputText.trim()) return
    setLoading(true); setStatusMsg('Generating content...')
    onSetActiveAgent(STUDIO_ID)
    try {
      const msg = `Create a ${contentType} about: ${inputText}${urlInput ? `. Additional context URL: ${urlInput}` : ''}`
      const result = await callAIAgent(msg, STUDIO_ID)
      if (result.success) {
        const parsed = result?.response?.result ?? {}
        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : []
        const output: StudioOutput = {
          id: Date.now().toString(), type: contentType, prompt: inputText,
          content: parsed?.content ?? '', title: parsed?.title ?? 'Untitled',
          sections: Array.isArray(parsed?.sections) ? parsed.sections : [],
          researchSummary: parsed?.research_summary ?? '',
          wordCount: parsed?.word_count ?? 0,
          fileUrl: files.length > 0 ? files[0]?.file_url : undefined,
          createdAt: new Date().toISOString()
        }
        onAddOutput(output)
        setCurrentOutput(output)
        setStatusMsg('Content generated!')
      } else { setStatusMsg('Generation failed. Try again.') }
    } catch { setStatusMsg('Error generating content.') }
    setLoading(false); onSetActiveAgent(null)
    setTimeout(() => setStatusMsg(''), 4000)
  }

  return (
    <div className="h-full flex">
      <div className="w-80 border-r border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <h2 className="text-lg font-bold text-white mb-4">AI Studio</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Output Type</label>
              <div className="grid grid-cols-3 gap-1">
                {TYPES.map(t => {
                  const Icon = t.icon
                  return (
                    <button key={t.id} onClick={() => setContentType(t.id)} className={`flex flex-col items-center gap-1 p-2 rounded-lg text-xs transition-colors ${contentType === t.id ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'text-slate-400 hover:bg-slate-800'}`}>
                      <Icon size={16} />{t.label}
                    </button>
                  )
                })}
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Topic / Prompt</label>
              <Textarea placeholder="Describe what you want to create..." value={inputText} onChange={e => setInputText(e.target.value)} className="bg-slate-900 border-slate-600 text-white" rows={4} />
            </div>
            <div>
              <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Reference URL (optional)</label>
              <Input placeholder="https://..." value={urlInput} onChange={e => setUrlInput(e.target.value)} className="bg-slate-900 border-slate-600 text-white" />
            </div>
            <Button onClick={handleGenerate} disabled={loading || !inputText.trim()} className="w-full bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600">
              {loading ? <><FiLoader className="mr-2 animate-spin" /> Generating...</> : 'Generate'}
            </Button>
            {statusMsg && <p className={`text-sm ${statusMsg.includes('failed') || statusMsg.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>{statusMsg}</p>}
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            <p className="text-xs text-slate-500 px-2 py-1 uppercase tracking-wider">History</p>
            {outputs.length === 0 && <p className="text-sm text-slate-500 text-center py-4">No outputs yet</p>}
            {outputs.map(o => (
              <button key={o.id} onClick={() => setCurrentOutput(o)} className={`w-full text-left p-2.5 rounded-lg text-sm transition-colors ${currentOutput?.id === o.id ? 'bg-indigo-500/15 text-white border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800'}`}>
                <p className="font-medium truncate">{o.title || o.prompt}</p>
                <p className="text-xs text-slate-500 mt-0.5">{o.type}</p>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-6">
            {!currentOutput ? (
              <div className="flex flex-col items-center justify-center h-96 text-center">
                <FiFileText size={48} className="text-slate-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-300">Generate Content</h3>
                <p className="text-sm text-slate-500 mt-1">Select a type and enter your prompt to get started</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-white">{currentOutput.title || 'Untitled'}</h2>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="bg-indigo-500/20 text-indigo-300">{currentOutput.type}</Badge>
                      {(currentOutput.wordCount ?? 0) > 0 && <span className="text-xs text-slate-500">{currentOutput.wordCount} words</span>}
                    </div>
                  </div>
                  {currentOutput.fileUrl && (
                    <a href={currentOutput.fileUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="border-slate-600 text-slate-300"><FiDownload className="mr-1" /> Download</Button>
                    </a>
                  )}
                </div>
                {currentOutput.researchSummary && (
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Research Summary</CardTitle></CardHeader>
                    <CardContent>{renderMarkdown(currentOutput.researchSummary)}</CardContent>
                  </Card>
                )}
                {currentOutput.content && (
                  <Card className="bg-slate-800 border-slate-700">
                    <CardContent className="p-6">{renderMarkdown(currentOutput.content)}</CardContent>
                  </Card>
                )}
                {Array.isArray(currentOutput.sections) && currentOutput.sections.length > 0 && (
                  <div className="space-y-4">
                    {currentOutput.sections.map((sec, i) => (
                      <Card key={i} className="bg-slate-800/50 border-slate-700">
                        <CardHeader className="pb-2"><CardTitle className="text-white text-base">{sec?.heading ?? `Section ${i + 1}`}</CardTitle></CardHeader>
                        <CardContent>{renderMarkdown(sec?.body ?? '')}</CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}
