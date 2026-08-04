import { useState } from 'react'
import { Link2, FileText, Loader2 } from 'lucide-react'
import { jobsApi } from '../api'

export default function JobInput({ onJobLoaded }) {
  const [mode, setMode]         = useState('url')
  const [url, setUrl]           = useState('')
  const [text, setText]         = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany]   = useState('')
  const [loading, setLoading]   = useState(false)

  const handleScrape = async () => {
    if (!url.trim()) return
    setLoading(true)
    try {
      const { data } = await jobsApi.scrape(url)
      setJobTitle(data.title || '')
      setCompany(data.company || '')
      setText(data.text)
      onJobLoaded({ title: data.title, company: data.company, description: data.text, url })
      setMode('text')
    } catch (err) {
      alert('Scraping failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleManual = () => {
    if (!text.trim()) return
    onJobLoaded({ title: jobTitle, company, description: text, url: '' })
  }

  const TAB_CLS = (active) =>
    `flex-1 py-2 rounded-lg text-sm font-medium border transition-all flex items-center justify-center gap-1.5 ${
      active
        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
        : 'text-slate-500 hover:text-slate-300 border-white/[0.05] hover:border-white/10'
    }`

  return (
    <div className="card">
      <h2 className="font-semibold text-slate-100 mb-4">Job Posting</h2>
      <div className="flex gap-2 mb-4">
        <button onClick={() => setMode('url')} className={TAB_CLS(mode === 'url')}>
          <Link2 className="w-3.5 h-3.5" /> Job URL
        </button>
        <button onClick={() => setMode('text')} className={TAB_CLS(mode === 'text')}>
          <FileText className="w-3.5 h-3.5" /> Paste Description
        </button>
      </div>

      {mode === 'url' && (
        <div className="space-y-3">
          <input
            className="input"
            type="url"
            placeholder="https://careers.company.com/job/12345"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button onClick={handleScrape} disabled={loading || !url.trim()} className="btn-primary w-full disabled:opacity-40">
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Scraping...</>
              : 'Fetch Job Description'
            }
          </button>
        </div>
      )}

      {mode === 'text' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Job Title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            <input className="input" placeholder="Company Name" value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <textarea
            className="textarea"
            rows={8}
            placeholder="Paste job description here..."
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              onJobLoaded({ title: jobTitle, company, description: e.target.value, url: '' })
            }}
          />
          <button onClick={handleManual} disabled={!text.trim()} className="btn-primary w-full disabled:opacity-40">
            Use This Job Description
          </button>
        </div>
      )}
    </div>
  )
}
