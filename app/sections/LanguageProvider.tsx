'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

type Language = 'en' | 'hi'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const translations: Record<string, Record<Language, string>> = {
  // Sidebar
  'nav.dashboard': { en: 'Dashboard', hi: 'डैशबोर्ड' },
  'nav.goals': { en: 'Goals & Plans', hi: 'लक्ष्य और योजनाएँ' },
  'nav.tasks': { en: 'Task Board', hi: 'टास्क बोर्ड' },
  'nav.focus': { en: 'Do It Now', hi: 'अभी करो' },
  'nav.studio': { en: 'AI Studio', hi: 'AI स्टूडियो' },
  'nav.knowledge': { en: 'Knowledge Base', hi: 'ज्ञान आधार' },
  'nav.meetings': { en: 'Meetings', hi: 'मीटिंग्स' },
  'nav.analytics': { en: 'Analytics', hi: 'विश्लेषण' },
  // Dashboard
  'dashboard.title': { en: 'Dashboard', hi: 'डैशबोर्ड' },
  'dashboard.subtitle': { en: 'Your execution overview', hi: 'आपका कार्यान्वयन अवलोकन' },
  'dashboard.score': { en: 'Execution Score', hi: 'कार्यान्वयन स्कोर' },
  'dashboard.streak': { en: 'Streak', hi: 'लगातार दिन' },
  'dashboard.completed': { en: 'Completed', hi: 'पूर्ण' },
  'dashboard.todayTasks': { en: "Today's Tasks", hi: 'आज के कार्य' },
  'dashboard.noTasks': { en: 'No pending tasks. Create a goal to generate your plan.', hi: 'कोई लंबित कार्य नहीं। योजना बनाने के लिए एक लक्ष्य बनाएँ।' },
  'dashboard.newGoal': { en: 'New Goal', hi: 'नया लक्ष्य' },
  'dashboard.doItNow': { en: 'Do It Now', hi: 'अभी करो' },
  'dashboard.aiStudio': { en: 'AI Studio', hi: 'AI स्टूडियो' },
  'dashboard.planObjective': { en: 'Plan your next objective', hi: 'अगला उद्देश्य तैयार करें' },
  'dashboard.startFocus': { en: 'Start a focus session', hi: 'फोकस सत्र शुरू करें' },
  'dashboard.generateContent': { en: 'Generate content', hi: 'सामग्री बनाएँ' },
  // Goals
  'goals.title': { en: 'Goals & Plans', hi: 'लक्ष्य और योजनाएँ' },
  'goals.new': { en: 'New Goal', hi: 'नया लक्ष्य' },
  'goals.generatePlan': { en: 'Generate Plan', hi: 'योजना बनाएँ' },
  'goals.regenerate': { en: 'Regenerate', hi: 'पुनः बनाएँ' },
  'goals.creating': { en: 'Generating plan...', hi: 'योजना बना रहे हैं...' },
  'goals.selectGoal': { en: 'Select a goal to view its plan', hi: 'योजना देखने के लिए लक्ष्य चुनें' },
  'goals.noGoals': { en: 'No goals yet', hi: 'अभी कोई लक्ष्य नहीं' },
  'goals.titleLabel': { en: 'Title', hi: 'शीर्षक' },
  'goals.descLabel': { en: 'Description', hi: 'विवरण' },
  'goals.create': { en: 'Create Goal', hi: 'लक्ष्य बनाएँ' },
  // Tasks
  'tasks.title': { en: 'Task Board', hi: 'टास्क बोर्ड' },
  'tasks.table': { en: 'Table', hi: 'तालिका' },
  'tasks.board': { en: 'Board', hi: 'बोर्ड' },
  'tasks.noTasks': { en: 'No tasks yet. Generate a plan from Goals.', hi: 'अभी कोई कार्य नहीं। लक्ष्यों से योजना बनाएँ।' },
  'tasks.stuck': { en: "I'm Stuck", hi: 'मुझे मदद चाहिए' },
  'tasks.stuckHelp': { en: 'Stuck? Get Help', hi: 'अटके? मदद पाएँ' },
  'tasks.analyzing': { en: 'Analyzing...', hi: 'विश्लेषण...' },
  'tasks.focusMode': { en: 'Focus Mode', hi: 'फोकस मोड' },
  'tasks.start': { en: 'Start', hi: 'शुरू' },
  'tasks.done': { en: 'Done', hi: 'पूर्ण' },
  'tasks.startTask': { en: 'Start Task', hi: 'कार्य शुरू करें' },
  'tasks.markDone': { en: 'Mark Done', hi: 'पूर्ण चिह्नित करें' },
  'tasks.addProof': { en: 'Add Proof', hi: 'प्रमाण जोड़ें' },
  'tasks.verified': { en: 'Verified', hi: 'सत्यापित' },
  'tasks.needsReview': { en: 'Needs Review', hi: 'समीक्षा आवश्यक' },
  'tasks.proofTitle': { en: 'Proof of Completion', hi: 'पूर्णता का प्रमाण' },
  'tasks.uploadScreenshot': { en: 'Upload Screenshot', hi: 'स्क्रीनशॉट अपलोड करें' },
  'tasks.explanation': { en: 'Explanation', hi: 'स्पष्टीकरण' },
  'tasks.submitProof': { en: 'Submit Proof', hi: 'प्रमाण जमा करें' },
  'tasks.verifying': { en: 'Verifying with AI...', hi: 'AI से सत्यापित कर रहे हैं...' },
  // Focus mode
  'focus.title': { en: 'Focus Mode', hi: 'फोकस मोड' },
  'focus.noTask': { en: 'No task selected', hi: 'कोई कार्य चयनित नहीं' },
  'focus.selectTask': { en: 'Select a task from the Task Board and click Focus Mode', hi: 'टास्क बोर्ड से कार्य चुनें और फोकस मोड पर क्लिक करें' },
  'focus.complete': { en: 'Complete', hi: 'पूर्ण करें' },
  'focus.exitWarn': { en: 'Exit Focus?', hi: 'फोकस मोड छोड़ें?' },
  'focus.exitMsg': { en: "Leaving early won't count toward your streak.", hi: 'जल्दी छोड़ने से आपकी लगातार संख्या नहीं बढ़ेगी।' },
  'focus.stay': { en: 'Stay', hi: 'रुकें' },
  'focus.exit': { en: 'Exit', hi: 'बाहर जाएँ' },
  'focus.reflection': { en: 'Reflection', hi: 'विचार' },
  'focus.reflectionMsg': { en: 'Great work completing this task! Share your thoughts:', hi: 'यह कार्य पूरा करने पर बधाई! अपने विचार साझा करें:' },
  'focus.submitReflection': { en: 'Submit Reflection', hi: 'विचार जमा करें' },
  // Studio
  'studio.title': { en: 'AI Studio', hi: 'AI स्टूडियो' },
  'studio.generate': { en: 'Generate', hi: 'बनाएँ' },
  'studio.generating': { en: 'Generating...', hi: 'बना रहे हैं...' },
  'studio.download': { en: 'Download PDF', hi: 'PDF डाउनलोड करें' },
  'studio.report': { en: 'Report', hi: 'रिपोर्ट' },
  'studio.presentation': { en: 'Presentation', hi: 'प्रस्तुति' },
  'studio.summary': { en: 'Summary', hi: 'सारांश' },
  // Knowledge
  'knowledge.title': { en: 'Knowledge Base', hi: 'ज्ञान आधार' },
  'knowledge.upload': { en: 'Upload Documents', hi: 'दस्तावेज़ अपलोड करें' },
  'knowledge.ask': { en: 'Ask', hi: 'पूछें' },
  'knowledge.askPlaceholder': { en: 'Ask a question about your documents...', hi: 'अपने दस्तावेज़ों के बारे में सवाल पूछें...' },
  // Meetings
  'meetings.title': { en: 'Meeting Assistant', hi: 'मीटिंग सहायक' },
  'meetings.process': { en: 'Process Meeting', hi: 'मीटिंग प्रक्रिया करें' },
  'meetings.createTasks': { en: 'Create Tasks', hi: 'कार्य बनाएँ' },
  'meetings.processing': { en: 'Processing...', hi: 'प्रक्रिया हो रही है...' },
  // Analytics
  'analytics.title': { en: 'Analytics', hi: 'विश्लेषण' },
  'analytics.completionRate': { en: 'Completion Rate', hi: 'पूर्णता दर' },
  'analytics.focusHours': { en: 'Focus Hours', hi: 'फोकस घंटे' },
  'analytics.streakDays': { en: 'Streak Days', hi: 'लगातार दिन' },
  'analytics.xpLevel': { en: 'XP / Level', hi: 'अनुभव / स्तर' },
  // Common
  'common.tasks': { en: 'tasks', hi: 'कार्य' },
  'common.of': { en: 'of', hi: 'में से' },
  'common.days': { en: 'days', hi: 'दिन' },
  'common.level': { en: 'Level', hi: 'स्तर' },
  'common.score': { en: 'Score', hi: 'स्कोर' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें' },
  'common.save': { en: 'Save', hi: 'सहेजें' },
  'common.sampleData': { en: 'Sample Data', hi: 'नमूना डेटा' },
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key: string) => key,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const saved = localStorage.getItem('sb_language') as Language
    if (saved && (saved === 'en' || saved === 'hi')) {
      setLanguageState(saved)
    } else {
      // Auto-detect
      const browserLang = navigator.language || ''
      if (browserLang.startsWith('hi')) setLanguageState('hi')
    }
  }, [])

  const setLanguage = (lang: Language) => {
    setLanguageState(lang)
    if (typeof window !== 'undefined') localStorage.setItem('sb_language', lang)
  }

  const t = (key: string): string => {
    return translations[key]?.[language] || key
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage()

  return (
    <div className="flex items-center gap-1 bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/50">
      <button
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
          language === 'en' ? 'bg-indigo-500/30 text-indigo-300' : 'text-slate-400 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguage('hi')}
        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
          language === 'hi' ? 'bg-indigo-500/30 text-indigo-300' : 'text-slate-400 hover:text-white'
        }`}
      >
        HI
      </button>
    </div>
  )
}
