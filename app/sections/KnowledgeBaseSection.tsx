'use client'

import { useState, useRef, useEffect } from 'react'
import { FiUpload, FiFile, FiTrash2, FiSearch, FiLoader, FiMessageCircle } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { uploadAndTrainDocument, useRAGKnowledgeBase } from '@/lib/ragKnowledgeBase'
import { callAIAgent } from '@/lib/aiAgent'

const RAG_ID = '69ccdc996523efe1a71f2564'
const QA_AGENT_ID = '69ccdd0296a2f8ecfb5d135f'

interface QAMessage { role: 'user' | 'assistant'; content: string; citations?: { text: string; source: string }[]; confidence?: string; followUps?: string[] }

interface KnowledgeBaseProps {
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
}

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

export default function KnowledgeBaseSection({ activeAgentId, onSetActiveAgent }: KnowledgeBaseProps) {
  const { documents, loading: docsLoading, fetchDocuments, removeDocuments } = useRAGKnowledgeBase()
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  const [messages, setMessages] = useState<QAMessage[]>([])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { fetchDocuments(RAG_ID) }, [])

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true); setUploadMsg('Uploading and training...')
    try {
      for (let i = 0; i < files.length; i++) {
        await uploadAndTrainDocument(RAG_ID, files[i])
      }
      await fetchDocuments(RAG_ID)
      setUploadMsg('Upload complete!')
    } catch { setUploadMsg('Upload failed. Try again.') }
    setUploading(false)
    setTimeout(() => setUploadMsg(''), 4000)
  }

  const handleDelete = async (docName: string) => {
    try {
      await removeDocuments(RAG_ID, [docName])
    } catch { /* silent */ }
  }

  const handleAsk = async () => {
    if (!question.trim()) return
    const userMsg: QAMessage = { role: 'user', content: question }
    setMessages(prev => [...prev, userMsg])
    setQuestion(''); setAsking(true)
    onSetActiveAgent(QA_AGENT_ID)
    try {
      const result = await callAIAgent(question, QA_AGENT_ID)
      if (result.success) {
        const parsed = result?.response?.result ?? {}
        const assistantMsg: QAMessage = {
          role: 'assistant', content: parsed?.answer ?? 'No answer available.',
          citations: Array.isArray(parsed?.citations) ? parsed.citations : [],
          confidence: parsed?.confidence ?? undefined,
          followUps: Array.isArray(parsed?.follow_up_questions) ? parsed.follow_up_questions : []
        }
        setMessages(prev => [...prev, assistantMsg])
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Failed to get an answer. Please try again.' }])
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error connecting to agent.' }])
    }
    setAsking(false); onSetActiveAgent(null)
  }

  const docsList = Array.isArray(documents) ? documents : []

  return (
    <div className="h-full flex">
      <div className="w-72 border-r border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <h2 className="text-lg font-bold text-white mb-3">Knowledge Base</h2>
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files) }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${dragOver ? 'border-indigo-400 bg-indigo-500/10' : 'border-slate-600 hover:border-slate-500'}`}
          >
            <FiUpload size={20} className="mx-auto mb-2 text-slate-400" />
            <p className="text-xs text-slate-400">Drop files or click to upload</p>
            <p className="text-xs text-slate-500 mt-1">PDF, DOCX, TXT</p>
          </div>
          <input ref={fileRef} type="file" className="hidden" accept=".pdf,.docx,.txt" multiple onChange={e => handleUpload(e.target.files)} />
          {uploading && <p className="text-xs text-indigo-300 mt-2 flex items-center gap-1"><FiLoader className="animate-spin" /> Uploading...</p>}
          {uploadMsg && !uploading && <p className={`text-xs mt-2 ${uploadMsg.includes('failed') ? 'text-red-400' : 'text-green-400'}`}>{uploadMsg}</p>}
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            <p className="text-xs text-slate-500 px-2 py-1 uppercase tracking-wider">Documents ({docsList.length})</p>
            {docsLoading && <p className="text-xs text-slate-500 text-center py-4">Loading...</p>}
            {docsList.length === 0 && !docsLoading && <p className="text-xs text-slate-500 text-center py-4">No documents uploaded</p>}
            {docsList.map((doc, i) => (
              <div key={doc?.id ?? i} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800 group">
                <div className="flex items-center gap-2 min-w-0">
                  <FiFile size={14} className="text-slate-400 flex-shrink-0" />
                  <span className="text-sm text-slate-300 truncate">{doc?.fileName ?? 'Unknown'}</span>
                </div>
                {doc?.fileName && (
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.fileName)} className="opacity-0 group-hover:opacity-100 text-red-400 h-6 w-6 p-0"><FiTrash2 size={12} /></Button>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-slate-700">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2"><FiMessageCircle size={14} /> Ask your Knowledge Base</h3>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <FiSearch size={36} className="text-slate-600 mb-3" />
                <p className="text-sm text-slate-400">Upload documents and ask questions about them</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg p-3 ${msg.role === 'user' ? 'bg-indigo-500/20 text-white' : 'bg-slate-800 border border-slate-700'}`}>
                  {msg.role === 'assistant' ? renderMarkdown(msg.content) : <p className="text-sm">{msg.content}</p>}
                  {msg.role === 'assistant' && msg.confidence && (
                    <Badge variant="outline" className="mt-2 bg-blue-500/20 text-blue-300 text-xs">Confidence: {msg.confidence}</Badge>
                  )}
                  {msg.role === 'assistant' && Array.isArray(msg.citations) && msg.citations.length > 0 && (
                    <div className="mt-3 border-t border-slate-700 pt-2">
                      <p className="text-xs text-slate-500 mb-1">Sources:</p>
                      {msg.citations.map((c, ci) => (
                        <p key={ci} className="text-xs text-slate-400">- {c?.source ?? 'Unknown'}: {c?.text ?? ''}</p>
                      ))}
                    </div>
                  )}
                  {msg.role === 'assistant' && Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {msg.followUps.map((fq, fi) => (
                        <button key={fi} onClick={() => { setQuestion(fq); }} className="text-xs bg-slate-700 text-slate-300 rounded px-2 py-1 hover:bg-slate-600">{fq}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {asking && (
              <div className="flex justify-start">
                <div className="bg-slate-800 border border-slate-700 rounded-lg p-3"><FiLoader className="animate-spin text-indigo-400" /></div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="p-4 border-t border-slate-700">
          <div className="flex gap-2">
            <Input placeholder="Ask a question..." value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAsk() } }} className="bg-slate-900 border-slate-600 text-white" />
            <Button onClick={handleAsk} disabled={asking || !question.trim()} className="bg-indigo-500 hover:bg-indigo-600"><FiSearch size={16} /></Button>
          </div>
        </div>
      </div>
    </div>
  )
}
