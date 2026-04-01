'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { FiMic, FiMicOff, FiX, FiVolume2, FiVolumeX } from 'react-icons/fi'

interface VoiceAssistantProps {
  onCommand: (command: string, type: 'create_task' | 'show_today' | 'start_focus' | 'navigate' | 'unknown', payload?: string) => void
  language: string
}

export default function VoiceAssistant({ onCommand, language }: VoiceAssistantProps) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [showPanel, setShowPanel] = useState(false)
  const [ttsEnabled, setTtsEnabled] = useState(true)
  const [statusMsg, setStatusMsg] = useState('')
  const [waveAmplitudes, setWaveAmplitudes] = useState<number[]>(Array(12).fill(0.2))
  const recognitionRef = useRef<any>(null)
  const waveIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const speak = useCallback((text: string) => {
    if (!ttsEnabled || typeof window === 'undefined') return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US'
    utterance.rate = 0.95
    utterance.pitch = 1
    window.speechSynthesis.speak(utterance)
  }, [ttsEnabled, language])

  const parseCommand = useCallback((text: string): { type: 'create_task' | 'show_today' | 'start_focus' | 'navigate' | 'unknown'; payload?: string } => {
    const lower = text.toLowerCase().trim()
    // Create task
    if (lower.startsWith('create task') || lower.startsWith('add task') || lower.startsWith('new task') || lower.includes('टास्क बनाओ') || lower.includes('टास्क जोड़ो')) {
      const payload = text.replace(/^(create|add|new)\s+task\s*/i, '').trim()
      return { type: 'create_task', payload: payload || undefined }
    }
    // Show today
    if (lower.includes('show today') || lower.includes('today tasks') || lower.includes('today\'s tasks') || lower.includes('आज के टास्क')) {
      return { type: 'show_today' }
    }
    // Start focus
    if (lower.includes('start focus') || lower.includes('focus mode') || lower.includes('do it now') || lower.includes('फोकस मोड')) {
      return { type: 'start_focus' }
    }
    // Navigation
    if (lower.includes('go to') || lower.includes('open') || lower.includes('show')) {
      const sections = ['dashboard', 'goals', 'tasks', 'focus', 'studio', 'knowledge', 'meetings', 'analytics']
      for (const s of sections) {
        if (lower.includes(s)) return { type: 'navigate', payload: s }
      }
    }
    return { type: 'unknown' }
  }, [])

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setStatusMsg('Speech recognition not supported in this browser')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US'
    recognition.interimResults = true
    recognition.continuous = false

    recognition.onstart = () => {
      setIsListening(true)
      setStatusMsg('')
      waveIntervalRef.current = setInterval(() => {
        setWaveAmplitudes(prev => prev.map(() => 0.2 + Math.random() * 0.8))
      }, 120)
    }

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript
        } else {
          interim += event.results[i][0].transcript
        }
      }
      setTranscript(final || interim)
      if (final) {
        const { type, payload } = parseCommand(final)
        if (type !== 'unknown') {
          const responses: Record<string, string> = {
            create_task: language === 'hi' ? 'टास्क बना रहा हूँ' : 'Creating your task',
            show_today: language === 'hi' ? 'आज के टास्क दिखा रहा हूँ' : 'Showing today\'s tasks',
            start_focus: language === 'hi' ? 'फोकस मोड शुरू कर रहा हूँ' : 'Starting focus mode',
            navigate: language === 'hi' ? 'नेविगेट कर रहा हूँ' : `Navigating to ${payload}`,
          }
          speak(responses[type] || '')
          setStatusMsg(responses[type] || '')
          onCommand(final, type, payload)
        } else {
          const msg = language === 'hi' ? 'कमांड समझ नहीं आई। कृपया दोबारा कहें।' : 'Command not recognized. Try "create task", "show today tasks", or "start focus mode".'
          setStatusMsg(msg)
          speak(msg)
        }
      }
    }

    recognition.onerror = (event: any) => {
      setStatusMsg(`Error: ${event.error}`)
      setIsListening(false)
      if (waveIntervalRef.current) clearInterval(waveIntervalRef.current)
      setWaveAmplitudes(Array(12).fill(0.2))
    }

    recognition.onend = () => {
      setIsListening(false)
      if (waveIntervalRef.current) clearInterval(waveIntervalRef.current)
      setWaveAmplitudes(Array(12).fill(0.2))
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [language, parseCommand, onCommand, speak])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
    if (waveIntervalRef.current) clearInterval(waveIntervalRef.current)
    setWaveAmplitudes(Array(12).fill(0.2))
  }, [])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop()
      if (waveIntervalRef.current) clearInterval(waveIntervalRef.current)
      window.speechSynthesis.cancel()
    }
  }, [])

  return (
    <>
      {/* Floating mic button */}
      <button
        onClick={() => {
          if (showPanel) {
            stopListening()
            setShowPanel(false)
          } else {
            setShowPanel(true)
            setTranscript('')
            setStatusMsg('')
          }
        }}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 ${
          isListening
            ? 'bg-gradient-to-r from-red-500 to-pink-500 animate-pulse shadow-red-500/40'
            : 'bg-gradient-to-r from-indigo-500 to-violet-500 shadow-indigo-500/40'
        }`}
      >
        {isListening ? <FiMicOff size={22} className="text-white" /> : <FiMic size={22} className="text-white" />}
      </button>

      {/* Voice panel */}
      {showPanel && (
        <div className="fixed bottom-24 right-6 z-50 w-80 bg-slate-800/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h3 className="text-sm font-semibold text-white">Voice Assistant</h3>
            <div className="flex items-center gap-2">
              <button onClick={() => setTtsEnabled(!ttsEnabled)} className="text-slate-400 hover:text-white transition-colors p-1">
                {ttsEnabled ? <FiVolume2 size={14} /> : <FiVolumeX size={14} />}
              </button>
              <button onClick={() => { stopListening(); setShowPanel(false) }} className="text-slate-400 hover:text-white transition-colors p-1">
                <FiX size={14} />
              </button>
            </div>
          </div>

          {/* Waveform */}
          <div className="px-4 py-3 flex items-center justify-center gap-1 h-16">
            {waveAmplitudes.map((amp, i) => (
              <div
                key={i}
                className={`w-1.5 rounded-full transition-all duration-150 ${isListening ? 'bg-gradient-to-t from-indigo-500 to-violet-400' : 'bg-slate-600'}`}
                style={{ height: `${amp * 40}px` }}
              />
            ))}
          </div>

          {/* Transcript */}
          {transcript && (
            <div className="px-4 pb-2">
              <div className="bg-slate-900/60 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">Recognized:</p>
                <p className="text-sm text-white">{transcript}</p>
              </div>
            </div>
          )}

          {/* Status */}
          {statusMsg && (
            <div className="px-4 pb-2">
              <p className="text-xs text-indigo-300">{statusMsg}</p>
            </div>
          )}

          {/* Actions */}
          <div className="px-4 pb-4 pt-1">
            <button
              onClick={isListening ? stopListening : startListening}
              className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isListening
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30'
                  : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30'
              }`}
            >
              {isListening ? 'Stop Listening' : 'Start Listening'}
            </button>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                language === 'hi' ? '"टास्क बनाओ..."' : '"Create task..."',
                language === 'hi' ? '"आज के टास्क"' : '"Show today tasks"',
                language === 'hi' ? '"फोकस मोड"' : '"Start focus mode"'
              ].map((cmd, i) => (
                <span key={i} className="text-[10px] text-slate-500 bg-slate-900/50 px-2 py-0.5 rounded-full">{cmd}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
