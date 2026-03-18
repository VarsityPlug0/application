import { useState, useRef, useEffect } from 'react'
import { MessageSquare, X, Send, Loader2, Sparkles, Palette } from 'lucide-react'
import { aiApi } from '../api'

const STYLE_PRESETS = {
  classic:  { label: 'Classic Navy',    color: '#0f3c64' },
  minimal:  { label: 'Minimal B&W',     color: '#1e1e1e' },
  teal:     { label: 'Modern Teal',     color: '#004d4d' },
  maroon:   { label: 'Executive Red',   color: '#780014' },
  dark:     { label: 'Dark Charcoal',   color: '#23232d' },
}

const SUGGESTIONS = [
  'Make my summary more confident and impactful',
  'Shorten the work experience section',
  'Add more power words to my bullet points',
  'Make the tone more professional',
  'Highlight leadership skills more',
  'Change style to minimal',
  'Change style to teal',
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

      // Apply section updates if returned
      if (data.updatedSections?.length > 0) {
        // Update existing sections
        const merged = sections.map(s => {
          const update = data.updatedSections.find(u =>
            u.title.toLowerCase() === s.title.toLowerCase()
          )
          return update
            ? { ...s, edited: update.tailored, tailored: update.tailored, changes: update.changes }
            : s
        })
        // Append brand new sections that don't exist yet
        data.updatedSections.forEach(u => {
          const exists = merged.find(s => s.title.toLowerCase() === u.title.toLowerCase())
          if (!exists) {
            merged.push({ title: u.title, edited: u.tailored, tailored: u.tailored, original: '', changes: u.changes, accepted: true })
          }
        })
        onSectionsUpdate(merged)
      }

      // Apply style preset if returned
      if (data.stylePreset && STYLE_PRESETS[data.stylePreset]) {
        onStyleChange(data.stylePreset)
      }

      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: data.reply, updatedSections: data.updatedSections, stylePreset: data.stylePreset }
      ])
    } catch (err) {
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
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 rounded-full shadow-lg transition-all hover:scale-105"
        >
          <Sparkles className="w-5 h-5" />
          <span className="font-medium text-sm">AI Edit</span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-0 right-0 z-50 w-full sm:w-[420px] h-[560px] flex flex-col bg-white border border-gray-200 shadow-2xl sm:rounded-tl-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-brand-700 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="font-semibold text-sm">AI CV Editor</span>
            </div>
            <button onClick={() => setOpen(false)} className="hover:bg-brand-600 rounded p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Style presets bar */}
          <div className="flex gap-1.5 px-3 py-2 bg-gray-50 border-b border-gray-100 overflow-x-auto">
            <span className="flex items-center gap-1 text-xs text-gray-500 mr-1 shrink-0">
              <Palette className="w-3 h-3" /> Style:
            </span>
            {Object.entries(STYLE_PRESETS).map(([key, val]) => (
              <button
                key={key}
                onClick={() => { onStyleChange(key); setMessages(prev => [...prev, { role: 'assistant', content: `Style changed to "${val.label}". Download your PDF to see the new design.` }]) }}
                className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium shrink-0 border transition-all ${currentStyle === key ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
              >
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: val.color }} />
                {val.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.content === null ? (
                  <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-2.5">
                    <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                  }`}>
                    {m.content}
                    {m.updatedSections?.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-green-200">
                        <p className="text-xs text-green-700 font-medium">Updated sections:</p>
                        {m.updatedSections.map((s, j) => (
                          <p key={j} className="text-xs text-green-600">• {s.title}</p>
                        ))}
                      </div>
                    )}
                    {m.stylePreset && (
                      <p className="text-xs mt-1 opacity-70">Theme: {STYLE_PRESETS[m.stylePreset]?.label}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 flex gap-1.5 overflow-x-auto border-t border-gray-100">
              {SUGGESTIONS.slice(0, 4).map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  className="shrink-0 text-xs bg-gray-50 border border-gray-200 hover:bg-brand-50 hover:border-brand-300 text-gray-600 hover:text-brand-700 rounded-full px-3 py-1.5 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="px-3 py-3 border-t border-gray-200 flex gap-2">
            <input
              className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="e.g. Make my summary more impactful..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              disabled={loading}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              className="bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-full w-9 h-9 flex items-center justify-center transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
