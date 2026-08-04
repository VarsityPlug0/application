import { useState, useRef, useEffect } from 'react'
import { X, Send, Loader2, Sparkles, Palette } from 'lucide-react'
import { aiApi } from '../api'

const STYLE_PRESETS = {
  classic: { label: 'Classic Navy',  color: '#0f3c64' },
  minimal: { label: 'Minimal B&W',   color: '#1e1e1e' },
  teal:    { label: 'Modern Teal',   color: '#004d4d' },
  maroon:  { label: 'Executive Red', color: '#780014' },
  dark:    { label: 'Dark Charcoal', color: '#23232d' },
}

const SUGGESTIONS = [
  'Make my summary more confident and impactful',
  'Shorten the work experience section',
  'Add more power words to my bullet points',
  'Make the tone more professional',
]

export default function CVChat({ sections, jobDescription, onSectionsUpdate, onStyleChange, currentStyle }) {
  const [open, setOpen]       = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I can help you refine your CV. Ask me to rewrite sections, change tone, add keywords, or change the PDF style. What would you like to improve?" }
  ])
  const [input, setInput]     = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef             = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')

    const userMsg = { role: 'user', content: msg }
    const history = messages.filter(m => m.role !== 'system')
    setMessages(prev => [...prev, userMsg, { role: 'assistant', content: null }])
    setLoading(true)

    try {
      const { data } = await aiApi.chat(sections, msg, history, jobDescription)

      if (data.updatedSections?.length > 0) {
        const merged = sections.map(s => {
          const update = data.updatedSections.find(u => u.title.toLowerCase() === s.title.toLowerCase())
          return update ? { ...s, edited: update.tailored, tailored: update.tailored, changes: update.changes } : s
        })
        data.updatedSections.forEach(u => {
          const exists = merged.find(s => s.title.toLowerCase() === u.title.toLowerCase())
          if (!exists) merged.push({ title: u.title, edited: u.tailored, tailored: u.tailored, original: '', changes: u.changes, accepted: true })
        })
        onSectionsUpdate(merged)
      }

      if (data.stylePreset && STYLE_PRESETS[data.stylePreset]) {
        onStyleChange(data.stylePreset)
      }

      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: data.reply, updatedSections: data.updatedSections, stylePreset: data.stylePreset }
      ])
    } catch {
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed z-50 flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-3 rounded-full shadow-lg shadow-indigo-500/30 transition-all hover:scale-105"
          style={{ bottom: 'max(1.5rem, calc(1.5rem + env(safe-area-inset-bottom)))', right: '1.5rem' }}
        >
          <Sparkles className="w-5 h-5" />
          <span className="font-medium text-sm">AI Edit</span>
        </button>
      )}

      {open && (
        <div
          className="fixed bottom-0 right-0 z-50 w-full sm:w-[420px] flex flex-col bg-slate-950 border border-white/10 shadow-2xl sm:rounded-tl-2xl overflow-hidden"
          style={{ height: 'min(560px, 85dvh)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-white" />
              <span className="font-semibold text-sm text-white">AI CV Editor</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-white/70 hover:text-white transition-colors p-1 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Style presets bar */}
          <div className="flex gap-1.5 px-3 py-2 bg-slate-900/80 border-b border-white/[0.06] overflow-x-auto">
            <span className="flex items-center gap-1 text-xs text-slate-600 mr-1 shrink-0">
              <Palette className="w-3 h-3" /> Style:
            </span>
            {Object.entries(STYLE_PRESETS).map(([key, val]) => (
              <button
                key={key}
                onClick={() => {
                  onStyleChange(key)
                  setMessages(prev => [...prev, { role: 'assistant', content: `Style changed to "${val.label}". Download your PDF to see the new design.` }])
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium shrink-0 border transition-all ${
                  currentStyle === key
                    ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-300'
                    : 'border-white/[0.08] text-slate-500 hover:text-slate-300 hover:border-white/15'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full inline-block border border-white/20" style={{ background: val.color }} />
                {val.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.content === null ? (
                  <div className="bg-slate-800/80 rounded-2xl rounded-bl-sm px-4 py-2.5">
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  </div>
                ) : (
                  <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-sm'
                      : 'bg-slate-800/80 text-slate-300 rounded-bl-sm'
                  }`}>
                    {m.content}
                    {m.updatedSections?.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-emerald-500/20">
                        <p className="text-xs text-emerald-400 font-medium">Updated sections:</p>
                        {m.updatedSections.map((s, j) => (
                          <p key={j} className="text-xs text-emerald-500">• {s.title}</p>
                        ))}
                      </div>
                    )}
                    {m.stylePreset && (
                      <p className="text-xs mt-1 opacity-60">Theme: {STYLE_PRESETS[m.stylePreset]?.label}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 flex gap-1.5 overflow-x-auto border-t border-white/[0.06]">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  className="shrink-0 text-xs bg-slate-800/60 border border-white/[0.08] hover:bg-indigo-500/15 hover:border-indigo-500/30 text-slate-500 hover:text-indigo-300 rounded-full px-3 py-1.5 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="px-3 py-3 border-t border-white/[0.06] flex gap-2">
            <input
              className="flex-1 bg-slate-800/60 border border-white/10 rounded-full px-4 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40"
              placeholder="e.g. Make my summary more impactful..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              disabled={loading}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 text-white rounded-full w-9 h-9 flex items-center justify-center transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
