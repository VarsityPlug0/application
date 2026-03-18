import { useState } from 'react'
import { Link2, FileText, Loader2 } from 'lucide-react'
import { jobsApi } from '../api'

export default function JobInput({ onJobLoaded }) {
  const [mode, setMode] = useState('url')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [loading, setLoading] = useState(false)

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

  return (
    <div className="card">
      <h2 className="font-semibold text-lg mb-4">Job Posting</h2>
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('url')}
          className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${mode === 'url' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          <Link2 className="w-4 h-4 inline mr-1" /> Job URL
        </button>
        <button
          onClick={() => setMode('text')}
          className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${mode === 'text' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          <FileText className="w-4 h-4 inline mr-1" /> Paste Description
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
          <button onClick={handleScrape} disabled={loading || !url.trim()} className="btn-primary w-full">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Scraping...</> : 'Fetch Job Description'}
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
            onChange={(e) => { setText(e.target.value); onJobLoaded({ title: jobTitle, company, description: e.target.value, url: '' }) }}
          />
          <button onClick={handleManual} disabled={!text.trim()} className="btn-primary w-full">
            Use This Job Description
          </button>
        </div>
      )}
    </div>
  )
}
