import { useState, useEffect } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, FileCheck, Mail, Save, ArrowLeft, Download } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { aiApi, applicationsApi } from '../api'
import ScoreCard from '../components/ScoreCard'
import BulletEditor from '../components/BulletEditor'
import CoverLetter from '../components/CoverLetter'
import CVChat from '../components/CVChat'

export default function Review() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [app, setApp] = useState(null)
  const [analysis, setAnalysis] = useState(location.state?.analysis || null)
  const [tailored, setTailored] = useState(null)
  const [coverLetter, setCoverLetter] = useState('')
  const [editedSections, setEditedSections] = useState(null)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState('')
  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState('cv') // 'cv' | 'cover'
  const [stylePreset, setStylePreset] = useState('classic')

  const jobData = location.state?.jobData
  const cvId = location.state?.cvId

  useEffect(() => {
    applicationsApi.get(id).then(({ data }) => {
      setApp(data)
      if (data.tailoredCV) {
        const parsed = JSON.parse(data.tailoredCV)
        setTailored(parsed)
        setEditedSections(parsed.sections)
      }
      if (data.coverLetter) setCoverLetter(data.coverLetter)
    })
  }, [id])

  const handleTailorCV = async () => {
    if (!app || !analysis) return
    setLoading(true)
    setStep('Tailoring CV...')
    try {
      const { data } = await aiApi.tailor(
        app.masterCVId || cvId,
        app.jobDescription,
        analysis
      )
      setTailored(data)
      setEditedSections(data.sections)
      await applicationsApi.update(id, { tailoredCV: data })
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
      setStep('')
    }
  }

  const handleGenerateCoverLetter = async () => {
    if (!app) return
    setLoading(true)
    setStep('Writing cover letter...')
    try {
      const { data } = await aiApi.coverLetter(
        app.masterCVId || cvId,
        app.jobDescription,
        app.jobTitle,
        app.company
      )
      setCoverLetter(data.coverLetter)
      await applicationsApi.update(id, { coverLetter: data.coverLetter })
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
      setStep('')
    }
  }

  const handleSave = async () => {
    await applicationsApi.update(id, {
      tailoredCV: editedSections ? { sections: editedSections } : undefined,
      coverLetter: coverLetter || undefined,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleDownloadPDF = () => {
    const rawSections = editedSections || tailored?.sections || []
    const toStr = (v) => {
      if (!v) return ''
      if (typeof v === 'string') return v
      if (Array.isArray(v)) return v.join('\n')
      return String(v)
    }
    const sections = rawSections.map(s => ({
      title: s.title,
      text: toStr(s.edited || s.tailored || s.original).trim(),
    })).filter(s => s.text.length > 0)

    if (sections.length === 0) {
      alert('No content found. Please tailor your CV first.')
      return
    }

    // ── Extract real name + contact info from CV content ─────
    const cvContent = app.masterCV?.content || ''
    const contentLines = cvContent.split('\n').map(l => l.trim()).filter(Boolean)

    // First meaningful line that looks like a name (not an email/phone/url)
    const candidateName = contentLines.find(l =>
      l.length > 2 && l.length < 60 &&
      !/[@\/\(\)\d{4,}]/.test(l) &&
      !/^(curriculum|vitae|resume|cv|profile|summary)/i.test(l)
    ) || app.masterCV?.name || 'Applicant'

    const emailMatch = cvContent.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
    const phoneMatch = cvContent.match(/(\+27|0)[0-9\s\-\(\)]{7,14}/)
    const linkedinMatch = cvContent.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i)
    const locationMatch = cvContent.match(/(johannesburg|pretoria|cape town|durban|sandton|midrand|gauteng|limpopo)[a-z,\s]*/i)

    const email    = emailMatch    ? emailMatch[0].trim()    : ''
    const phone    = phoneMatch    ? phoneMatch[0].trim()    : ''
    const linkedin = linkedinMatch ? linkedinMatch[0].trim() : ''
    const location = locationMatch ? locationMatch[0].trim() : ''

    const contactParts = [email, phone, linkedin, location].filter(Boolean)

    // ── PDF Setup ─────────────────────────────────────────────
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageW  = doc.internal.pageSize.getWidth()
    const pageH  = doc.internal.pageSize.getHeight()
    const mL     = 20
    const mR     = 20
    const maxW   = pageW - mL - mR
    const lh     = 5.2
    let y        = 0

    // Palette — driven by stylePreset
    const PALETTES = {
      classic: { NAVY:[22,60,100],  STEEL:[52,100,148], LGRAY:[245,245,250], MGRAY:[150,150,150], BLACK:[30,30,30]  },
      minimal: { NAVY:[20,20,20],   STEEL:[90,90,90],   LGRAY:[245,245,245], MGRAY:[140,140,140], BLACK:[20,20,20]  },
      teal:    { NAVY:[0,77,77],    STEEL:[0,140,140],  LGRAY:[240,250,250], MGRAY:[120,150,150], BLACK:[20,40,40]  },
      maroon:  { NAVY:[100,15,35],  STEEL:[165,30,55],  LGRAY:[250,242,244], MGRAY:[160,130,135], BLACK:[40,20,25]  },
      dark:    { NAVY:[30,30,45],   STEEL:[100,85,175], LGRAY:[242,242,248], MGRAY:[130,130,160], BLACK:[25,25,35]  },
    }
    const { NAVY, STEEL, LGRAY, MGRAY, BLACK } = PALETTES[stylePreset] || PALETTES.classic

    const newPage = () => { doc.addPage(); y = 22 }
    const guard   = (need) => { if (y + need > pageH - 18) newPage() }

    // ── HEADER ────────────────────────────────────────────────
    // Background
    doc.setFillColor(...NAVY)
    doc.rect(0, 0, pageW, 44, 'F')

    // Name
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(24)
    doc.setTextColor(255, 255, 255)
    doc.text(candidateName.toUpperCase(), pageW / 2, 18, { align: 'center' })

    // Job target line (subtle)
    const targetJob = app.jobTitle && app.jobTitle !== 'Unknown Position' ? app.jobTitle : ''
    if (targetJob) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(160, 200, 235)
      doc.text(targetJob, pageW / 2, 27, { align: 'center' })
    }

    // Contact row
    if (contactParts.length > 0) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(200, 225, 245)
      const contactLine = contactParts.join('   |   ')
      const wrapped = doc.splitTextToSize(contactLine, maxW)
      doc.text(wrapped[0], pageW / 2, 37, { align: 'center' })
    }

    // Steel accent bar under header
    doc.setFillColor(...STEEL)
    doc.rect(0, 44, pageW, 1.5, 'F')

    y = 54
    doc.setTextColor(...BLACK)

    // ── BULLET RENDERER ───────────────────────────────────────
    const drawBullet = (text) => {
      const textX = mL + 7
      const wrapW = maxW - 7
      const lines = doc.splitTextToSize(text, wrapW)
      guard(lines.length * lh + 1)
      // Bullet dot
      doc.setFillColor(...STEEL)
      doc.circle(mL + 2.5, y - 1.4, 1, 'F')
      lines.forEach((ln, i) => {
        doc.text(ln, i === 0 ? textX : textX, y)
        y += lh
      })
      y += 0.5
    }

    // ── SECTION RENDERER ──────────────────────────────────────
    const drawSection = (title, text) => {
      guard(20)

      // Section heading background strip
      doc.setFillColor(...LGRAY)
      doc.rect(mL, y - 5, maxW, 7, 'F')

      // Left accent bar
      doc.setFillColor(...NAVY)
      doc.rect(mL, y - 5, 3, 7, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...NAVY)
      doc.text(title.toUpperCase(), mL + 6, y)
      y += 5

      // Thin rule
      doc.setDrawColor(...STEEL)
      doc.setLineWidth(0.2)
      doc.line(mL, y, pageW - mR, y)
      y += 5

      // Body text
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(...BLACK)

      text.split('\n').forEach(raw => {
        const t = raw.trim()
        if (!t) { y += 1.5; return }

        if (/^[•\-\*]/.test(t)) {
          drawBullet(t.replace(/^[•\-\*]\s*/, ''))
        } else if (/^\d+\./.test(t)) {
          drawBullet(t.replace(/^\d+\.\s*/, ''))
        } else {
          const wrapped = doc.splitTextToSize(t, maxW)
          wrapped.forEach(ln => {
            guard(lh)
            doc.text(ln, mL, y)
            y += lh
          })
        }
      })

      y += 7
    }

    // ── RENDER SECTIONS ───────────────────────────────────────
    sections.forEach(s => drawSection(s.title, s.text))

    // ── FOOTER ────────────────────────────────────────────────
    const total = doc.internal.getNumberOfPages()
    for (let p = 1; p <= total; p++) {
      doc.setPage(p)
      doc.setFillColor(...LGRAY)
      doc.rect(0, pageH - 12, pageW, 12, 'F')
      doc.setDrawColor(...STEEL)
      doc.setLineWidth(0.3)
      doc.line(0, pageH - 12, pageW, pageH - 12)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(...MGRAY)
      if (total > 1) doc.text(`${p} / ${total}`, pageW / 2, pageH - 5, { align: 'center' })
      if (email) doc.text(email, mL, pageH - 5)
      if (phone) doc.text(phone, pageW - mR, pageH - 5, { align: 'right' })
    }

    const fname = `${candidateName}${targetJob ? ' - ' + targetJob : ''}.pdf`.replace(/[<>:"/\\|?*]/g, '-')
    doc.save(fname)
  }

  const handleMarkApplied = async () => {
    await applicationsApi.update(id, { status: 'applied', appliedAt: new Date().toISOString() })
    navigate('/')
  }

  if (!app) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div></div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold">{app.jobTitle}</h1>
          <p className="text-gray-500 text-sm">{app.company}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={handleSave} className="btn-secondary text-sm flex items-center gap-1.5">
            <Save className="w-4 h-4" />
            {saved ? 'Saved!' : 'Save'}
          </button>
          {editedSections && (
            <button onClick={handleDownloadPDF} className="btn-secondary text-sm flex items-center gap-1.5">
              <Download className="w-4 h-4" /> Download PDF
            </button>
          )}
          <button onClick={handleMarkApplied} className="btn-primary text-sm flex items-center gap-1.5">
            <FileCheck className="w-4 h-4" /> Mark Applied
          </button>
        </div>
      </div>

      {analysis && <div className="mb-6"><ScoreCard analysis={analysis} /></div>}

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('cv')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'cv' ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          Tailored CV
        </button>
        <button
          onClick={() => setTab('cover')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'cover' ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
        >
          Cover Letter
        </button>
      </div>

      {loading && (
        <div className="card flex items-center gap-3 mb-4 text-brand-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">{step}</span>
        </div>
      )}

      {tab === 'cv' && (
        <div>
          {!tailored ? (
            <div className="card text-center py-8">
              <p className="text-gray-500 mb-4">Your CV hasn't been tailored yet.</p>
              <button onClick={handleTailorCV} disabled={loading} className="btn-primary inline-flex items-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Tailor My CV Now
              </button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-3">Review each section. Accept or edit AI suggestions. Green = included in final CV.</p>
              <BulletEditor
                sections={tailored.sections}
                onChange={(updated) => setEditedSections(updated)}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'cover' && (
        <div>
          {!coverLetter ? (
            <div className="card text-center py-8">
              <p className="text-gray-500 mb-4">No cover letter generated yet.</p>
              <button onClick={handleGenerateCoverLetter} disabled={loading} className="btn-primary inline-flex items-center gap-2">
                <Mail className="w-4 h-4" /> Generate Cover Letter
              </button>
            </div>
          ) : (
            <CoverLetter
              text={coverLetter}
              onChange={setCoverLetter}
              candidateName={(() => {
                const lines = (app.masterCV?.content || '').split('\n').map(l => l.trim()).filter(Boolean)
                return lines.find(l => l.length > 2 && l.length < 60 && !/[@\/\(\)\d{4,}]/.test(l) && !/^(curriculum|vitae|resume|cv)/i.test(l)) || app.masterCV?.name || 'Applicant'
              })()}
              email={(app.masterCV?.content || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || ''}
              phone={(app.masterCV?.content || '').match(/(\+27|0)[0-9\s\-\(\)]{7,14}/)?.[0]?.trim() || ''}
              jobTitle={app.jobTitle !== 'Unknown Position' ? app.jobTitle : ''}
              company={app.company !== 'Unknown Company' ? app.company : ''}
            />
          )}
        </div>
      )}

      {/* AI Chat panel */}
      {(tailored || editedSections) && (
        <CVChat
          sections={editedSections || tailored?.sections || []}
          jobDescription={app?.jobDescription}
          currentStyle={stylePreset}
          onStyleChange={setStylePreset}
          onSectionsUpdate={(updated) => {
            setEditedSections(updated)
            setTailored(prev => prev ? { ...prev, sections: updated } : prev)
          }}
        />
      )}
    </div>
  )
}
