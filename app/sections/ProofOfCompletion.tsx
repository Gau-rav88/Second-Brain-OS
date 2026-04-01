'use client'

import { useState, useRef } from 'react'
import { FiUpload, FiCheck, FiAlertTriangle, FiLoader, FiLink, FiFileText, FiImage, FiX } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { callAIAgent } from '@/lib/aiAgent'

const STUCK_COACH_ID = '69ccdceb75235fea759ef3fc' // Reuse stuck coach for verification

interface ProofData {
  proofImageUrl?: string
  proofText?: string
  proofLink?: string
  verificationStatus: 'none' | 'pending' | 'verified' | 'needs_review'
  verificationScore?: number
}

interface ProofOfCompletionProps {
  taskId: string
  taskTitle: string
  existingProof?: ProofData
  onProofSubmit: (taskId: string, proof: ProofData) => void
  language: string
}

export default function ProofOfCompletion({ taskId, taskTitle, existingProof, onProofSubmit, language }: ProofOfCompletionProps) {
  const [open, setOpen] = useState(false)
  const [proofText, setProofText] = useState(existingProof?.proofText || '')
  const [proofLink, setProofLink] = useState(existingProof?.proofLink || '')
  const [imagePreview, setImagePreview] = useState<string | null>(existingProof?.proofImageUrl || null)
  const [verifying, setVerifying] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [verificationResult, setVerificationResult] = useState<{ status: string; score: number } | null>(
    existingProof?.verificationStatus && existingProof.verificationStatus !== 'none'
      ? { status: existingProof.verificationStatus, score: existingProof.verificationScore || 0 }
      : null
  )
  const fileRef = useRef<HTMLInputElement>(null)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    if (!proofText.trim() && !imagePreview) {
      setStatusMsg(language === 'hi' ? 'कृपया कम से कम एक स्पष्टीकरण या स्क्रीनशॉट प्रदान करें' : 'Please provide at least an explanation or screenshot')
      return
    }
    setVerifying(true)
    setStatusMsg(language === 'hi' ? 'AI से सत्यापित कर रहे हैं...' : 'Verifying with AI...')

    try {
      const message = `Verify this proof of task completion.
Task: "${taskTitle}"
Proof explanation: ${proofText || 'No text explanation provided'}
Has screenshot: ${imagePreview ? 'Yes' : 'No'}
Reference link: ${proofLink || 'None'}

Analyze this proof and determine:
1. Is the proof sufficient to verify task completion?
2. What is your confidence score (0-100)?
Respond with your analysis including whether the task can be considered verified.`

      const result = await callAIAgent(message, STUCK_COACH_ID)
      if (result.success) {
        const parsed = result.response?.result || {}
        const analysis = parsed?.analysis || parsed?.motivation_message || ''
        const hasPositive = analysis.toLowerCase().includes('verified') || analysis.toLowerCase().includes('sufficient') || analysis.toLowerCase().includes('complete')
        const score = hasPositive ? 85 : 50
        const status = score >= 70 ? 'verified' : 'needs_review'

        setVerificationResult({ status, score })
        const proofData: ProofData = {
          proofImageUrl: imagePreview || undefined,
          proofText: proofText || undefined,
          proofLink: proofLink || undefined,
          verificationStatus: status as 'verified' | 'needs_review',
          verificationScore: score,
        }
        onProofSubmit(taskId, proofData)
        setStatusMsg('')
      } else {
        // Submit without AI verification
        const proofData: ProofData = {
          proofImageUrl: imagePreview || undefined,
          proofText: proofText || undefined,
          proofLink: proofLink || undefined,
          verificationStatus: 'pending',
          verificationScore: 0,
        }
        onProofSubmit(taskId, proofData)
        setStatusMsg(language === 'hi' ? 'प्रमाण सहेजा गया (AI सत्यापन उपलब्ध नहीं)' : 'Proof saved (AI verification unavailable)')
      }
    } catch {
      setStatusMsg(language === 'hi' ? 'सत्यापन त्रुटि' : 'Verification error')
    }
    setVerifying(false)
  }

  const statusBadge = existingProof?.verificationStatus === 'verified'
    ? { label: language === 'hi' ? 'सत्यापित' : 'Verified', className: 'bg-green-500/20 text-green-300 border-green-500/30', icon: FiCheck }
    : existingProof?.verificationStatus === 'needs_review'
    ? { label: language === 'hi' ? 'समीक्षा आवश्यक' : 'Needs Review', className: 'bg-amber-500/20 text-amber-300 border-amber-500/30', icon: FiAlertTriangle }
    : existingProof?.verificationStatus === 'pending'
    ? { label: language === 'hi' ? 'लंबित' : 'Pending', className: 'bg-blue-500/20 text-blue-300 border-blue-500/30', icon: FiLoader }
    : null

  return (
    <>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(true)} className="border-slate-600 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-300 transition-all duration-200 text-xs">
          <FiFileText size={12} className="mr-1" />
          {existingProof?.verificationStatus && existingProof.verificationStatus !== 'none'
            ? (language === 'hi' ? 'प्रमाण देखें' : 'View Proof')
            : (language === 'hi' ? 'प्रमाण जोड़ें' : 'Add Proof')}
        </Button>
        {statusBadge && (
          <Badge variant="outline" className={statusBadge.className}>
            <statusBadge.icon size={10} className="mr-1" />
            {statusBadge.label}
          </Badge>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">
              {language === 'hi' ? 'पूर्णता का प्रमाण' : 'Proof of Completion'}
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm text-slate-400">{taskTitle}</p>

          <div className="space-y-4 mt-2">
            {/* Image upload */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block flex items-center gap-1.5">
                <FiImage size={12} />
                {language === 'hi' ? 'स्क्रीनशॉट (वैकल्पिक)' : 'Screenshot (optional)'}
              </label>
              <input type="file" ref={fileRef} accept="image/*" onChange={handleImageUpload} className="hidden" />
              {imagePreview ? (
                <div className="relative group">
                  <img src={imagePreview} alt="Proof" className="w-full h-40 object-cover rounded-lg border border-slate-700" />
                  <button
                    onClick={() => { setImagePreview(null); if (fileRef.current) fileRef.current.value = '' }}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-900/80 flex items-center justify-center text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <FiX size={12} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full h-28 border-2 border-dashed border-slate-600 rounded-lg flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-indigo-400 hover:border-indigo-500/40 transition-all duration-200"
                >
                  <FiUpload size={20} />
                  <span className="text-xs">{language === 'hi' ? 'क्लिक करें या ड्रैग करें' : 'Click to upload'}</span>
                </button>
              )}
            </div>

            {/* Text explanation */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block flex items-center gap-1.5">
                <FiFileText size={12} />
                {language === 'hi' ? 'स्पष्टीकरण' : 'Explanation'}
              </label>
              <Textarea
                placeholder={language === 'hi' ? 'बताएँ कि आपने यह कार्य कैसे पूरा किया...' : 'Describe how you completed this task...'}
                value={proofText}
                onChange={e => setProofText(e.target.value)}
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-600 resize-none"
                rows={3}
              />
            </div>

            {/* Optional link */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block flex items-center gap-1.5">
                <FiLink size={12} />
                {language === 'hi' ? 'संदर्भ लिंक (वैकल्पिक)' : 'Reference Link (optional)'}
              </label>
              <Input
                placeholder="https://..."
                value={proofLink}
                onChange={e => setProofLink(e.target.value)}
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-600"
              />
            </div>

            {/* Verification result */}
            {verificationResult && (
              <div className={`p-3 rounded-lg border ${verificationResult.status === 'verified' ? 'bg-green-500/10 border-green-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {verificationResult.status === 'verified' ? (
                      <FiCheck className="text-green-400" size={16} />
                    ) : (
                      <FiAlertTriangle className="text-amber-400" size={16} />
                    )}
                    <span className={`text-sm font-medium ${verificationResult.status === 'verified' ? 'text-green-300' : 'text-amber-300'}`}>
                      {verificationResult.status === 'verified'
                        ? (language === 'hi' ? 'सत्यापित' : 'Verified')
                        : (language === 'hi' ? 'समीक्षा आवश्यक' : 'Needs Review')}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {language === 'hi' ? 'विश्वास' : 'Confidence'}: {verificationResult.score}%
                  </span>
                </div>
                {/* Score bar */}
                <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${verificationResult.score >= 70 ? 'bg-green-500' : 'bg-amber-500'}`}
                    style={{ width: `${verificationResult.score}%` }}
                  />
                </div>
              </div>
            )}

            {statusMsg && <p className="text-xs text-amber-400">{statusMsg}</p>}

            <Button
              onClick={handleSubmit}
              disabled={verifying}
              className="w-full bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 transition-all duration-200"
            >
              {verifying ? (
                <><FiLoader className="mr-2 animate-spin" /> {language === 'hi' ? 'सत्यापित कर रहे हैं...' : 'Verifying...'}</>
              ) : (
                <><FiCheck className="mr-2" /> {language === 'hi' ? 'प्रमाण जमा करें' : 'Submit Proof'}</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
