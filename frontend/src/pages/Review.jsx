import { useState, useEffect } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, FileCheck, Mail, Save, ArrowLeft, Download, RotateCcw, FileText, StickyNote } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { aiApi, applicationsApi } from '../api'
import ScoreCard from '../components/ScoreCard'
import BulletEditor from '../components/BulletEditor'
import CoverLetter from '../components/CoverLetter'
import CVChat from '../components/CVChat'

function extractContact(cvContent) {
  const lines = cvContent.split('\n').map(l => l.trim()).filter(Boolean)

  const candidateName = lines.find(l =>
    l.length > 2 && l.length < 60 &&
    !/[@\/\(\)\d{4,}]/.test(l) &&
    !/^(curriculum|vitae|resume|cv|profile|summary)/i.test(l)
  ) || 'Applicant'

  const emailMatch    = cvContent.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
  const phoneMatch    = cvContent.match(/(\+\d{1,3}[\s.-]?)?\(?\d{1,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,6}/)
  const linkedinMatch = cvContent.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i)

  return {
    candidateName,
    email:    emailMatch    ? emailMatch[0].trim()    : '',
    phone:    phoneMatch    ? phoneMatch[0].trim()    : '',
    linkedin: linkedinMatch ? linkedinMatch[0].trim() : '',
  }
}

export default function Review() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [app, setApp]                   = useState(null)
  const [analysis, setAnalysis]         = useState(location.state?.analysis || null)
  const [tailored, setTailored]         = useState(null)
  const [coverLetter, setCoverLetter]   = useState('')
  const [editedSections, setEditedSections] = useState(null)
  const [notes, setNotes]               = useState('')
  const [notesSaved, setNotesSaved]     = useState(false)
  const [loading, setLoading]           = useState(false)
  const [step, setStep]                 = useState('')
  const [saved, setSaved]               = useState(false)
  const [tab, setTab]                   = useState('cv')
  const [stylePreset, setStylePreset]   = useState('classic')
  const [photo, setPhoto]               = useState(null)

  const jobData = location.state?.jobData
  const cvId    = location.state?.cvId

  useEffect(() => {
    applicationsApi.get(id).then(({ data }) => {
      setApp(data)
      if (data.tailoredCV) {
        const parsed = JSON.parse(data.tailoredCV)
        setTailored(parsed)
        setEditedSections(parsed.sections)
      }
      if (data.coverLetter) setCoverLetter(data.coverLetter)
      if (data.notes) setNotes(data.notes)
      if (data.photoData) setPhoto(data.photoData)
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
    // Strip session-only `accepted` flag before persisting so sections always reload as accepted
    const sectionsToSave = editedSections
      ? editedSections.map(({ accepted, ...s }) => s)
      : undefined
    await applicationsApi.update(id, {
      tailoredCV:   sectionsToSave ? { sections: sectionsToSave } : undefined,
      coverLetter:  coverLetter || undefined,
      notes:        notes,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleSaveNotes = async () => {
    await applicationsApi.update(id, { notes })
    setNotesSaved(true)
    setTimeout(() => setNotesSaved(false), 2000)
  }

  const buildPDFDoc = () => {
    const rawSections = editedSections || tailored?.sections || []
    const toStr = (v) => {
      if (!v) return ''
      if (typeof v === 'string') return v
      if (Array.isArray(v)) return v.join('\n')
      return String(v)
    }
    const mapSection = s => ({
      title: s.title,
      text: toStr(s.edited || s.tailored || s.original).trim(),
    })

    let sections = rawSections
      .filter(s => s.accepted !== false)
      .map(mapSection)
      .filter(s => s.text.length > 0)

    // If user deselected everything, export all sections with content
    if (sections.length === 0) {
      sections = rawSections.map(mapSection).filter(s => s.text.length > 0)
    }

    if (sections.length === 0) return null

    const cvContent    = app.masterCV?.content || ''
    const { candidateName, email, phone, linkedin } = extractContact(cvContent)
    const finalName    = candidateName !== 'Applicant' ? candidateName : (app.masterCV?.name || 'Applicant')
    const contactParts = [email, phone, linkedin].filter(Boolean)

    const doc    = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageW  = doc.internal.pageSize.getWidth()
    const pageH  = doc.internal.pageSize.getHeight()
    const mL     = 20
    const mR     = 20
    const maxW   = pageW - mL - mR
    const lh     = 5.2
    let y        = 0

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

    const HEADER_H  = photo ? 52 : 44
    const PHOTO_SIZE = 34
    const PHOTO_X   = mL
    const PHOTO_Y   = (HEADER_H - PHOTO_SIZE) / 2
    const textStartX = photo ? mL + PHOTO_SIZE + 6 : 0
    const textAlign  = photo ? 'left' : 'center'
    const textX      = photo ? textStartX : pageW / 2

    doc.setFillColor(...NAVY)
    doc.rect(0, 0, pageW, HEADER_H, 'F')

    if (photo) {
      try {
        doc.setFillColor(255, 255, 255)
        doc.circle(PHOTO_X + PHOTO_SIZE / 2, PHOTO_Y + PHOTO_SIZE / 2, PHOTO_SIZE / 2 + 1, 'F')
        const fmt = photo.startsWith('data:image/png') ? 'PNG' : 'JPEG'
        doc.addImage(photo, fmt, PHOTO_X, PHOTO_Y, PHOTO_SIZE, PHOTO_SIZE, undefined, 'FAST')
      } catch (_) { /* skip photo if format unsupported */ }
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(photo ? 20 : 24)
    doc.setTextColor(255, 255, 255)
    doc.text(finalName.toUpperCase(), textX, photo ? PHOTO_Y + 10 : 18, { align: textAlign })

    const targetJob = app.jobTitle && app.jobTitle !== 'Unknown Position' ? app.jobTitle : ''
    if (targetJob) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(160, 200, 235)
      doc.text(targetJob, textX, photo ? PHOTO_Y + 20 : 27, { align: textAlign })
    }

    if (contactParts.length > 0) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(200, 225, 245)
      const contactLine = contactParts.join('   |   ')
      const maxContactW = photo ? pageW - mR - textStartX : maxW
      const wrapped = doc.splitTextToSize(contactLine, maxContactW)
      doc.text(wrapped[0], textX, photo ? PHOTO_Y + 32 : 37, { align: textAlign })
    }

    doc.setFillColor(...STEEL)
    doc.rect(0, HEADER_H, pageW, 1.5, 'F')

    y = HEADER_H + 10
    doc.setTextColor(...BLACK)

    const drawBullet = (text) => {
      const bTextX = mL + 7
      const wrapW  = maxW - 7
      const lines  = doc.splitTextToSize(text, wrapW)
      guard(lines.length * lh + 1)
      doc.setFillColor(...STEEL)
      doc.circle(mL + 2.5, y - 1.4, 1, 'F')
      lines.forEach(ln => { doc.text(ln, bTextX, y); y += lh })
      y += 0.5
    }

    const drawSection = (title, text) => {
      guard(20)
      doc.setFillColor(...LGRAY)
      doc.rect(mL, y - 5, maxW, 7, 'F')
      doc.setFillColor(...NAVY)
      doc.rect(mL, y - 5, 3, 7, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...NAVY)
      doc.text(title.toUpperCase(), mL + 6, y)
      y += 5
      doc.setDrawColor(...STEEL)
      doc.setLineWidth(0.2)
      doc.line(mL, y, pageW - mR, y)
      y += 5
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
          wrapped.forEach(ln => { guard(lh); doc.text(ln, mL, y); y += lh })
        }
      })
      y += 7
    }

    sections.forEach(s => drawSection(s.title, s.text))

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

    return { doc, candidateName: finalName, targetJob }
  }

  const handleDownloadPDF = () => {
    if ((editedSections || tailored?.sections || []).length === 0) {
      alert('No content found. Please tailor your CV first.')
      return
    }
    const result = buildPDFDoc()
    if (!result) { alert('No accepted sections to export.'); return }
    const { doc, candidateName, targetJob } = result
    const fname = `${candidateName}${targetJob ? ' - ' + targetJob : ''}.pdf`.replace(/[<>:"/\\|?*]/g, '-')
    doc.save(fname)
  }

  const handleDownloadCoverLetterPDF = () => {
    if (!coverLetter) return
    const cvContent = app?.masterCV?.content || ''
    const { candidateName, email, phone } = extractContact(cvContent)
    const finalName = candidateName !== 'Applicant' ? candidateName : (app?.masterCV?.name || 'Applicant')

    const doc   = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const mL    = 25
    const mR    = 25
    const maxW  = pageW - mL - mR
    const lh    = 6
    let y       = 30

    // Header
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(22, 60, 100)
    doc.text(finalName.toUpperCase(), mL, y)
    y += 7

    if (email || phone) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(100, 100, 100)
      doc.text([email, phone].filter(Boolean).join('   |   '), mL, y)
      y += 4
    }

    doc.setDrawColor(52, 100, 148)
    doc.setLineWidth(0.5)
    doc.line(mL, y, pageW - mR, y)
    y += 10

    // Job info
    if (app.jobTitle && app.jobTitle !== 'Unknown Position') {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(30, 30, 30)
      doc.text(`Re: ${app.jobTitle}${app.company && app.company !== 'Unknown Company' ? ' — ' + app.company : ''}`, mL, y)
      y += 8
    }

    // Date
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(120, 120, 120)
    doc.text(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), mL, y)
    y += 12

    // Body
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.5)
    doc.setTextColor(30, 30, 30)

    coverLetter.split('\n').forEach(raw => {
      const t = raw.trim()
      if (!t) { y += lh * 0.5; return }
      const lines = doc.splitTextToSize(t, maxW)
      lines.forEach(ln => {
        if (y > pageH - 20) { doc.addPage(); y = 30 }
        doc.text(ln, mL, y)
        y += lh
      })
      y += 2
    })

    const fname = `Cover Letter - ${finalName}${app.company && app.company !== 'Unknown Company' ? ' - ' + app.company : ''}.pdf`.replace(/[<>:"/\\|?*]/g, '-')
    doc.save(fname)
  }

  const handleMarkApplied = async () => {
    await applicationsApi.update(id, { status: 'applied', appliedAt: new Date().toISOString() })
    navigate('/')
  }

  if (!app) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600" /></div>
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Top bar */}
      <div className="flex flex-wrap items-start gap-3 mb-6">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600 mt-1 min-h-[44px] min-w-[44px] flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg sm:text-xl font-bold truncate">{app.jobTitle}</h1>
          <p className="text-gray-500 text-sm truncate">{app.company}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={handleSave} className="btn-secondary text-sm flex items-center gap-1.5 min-h-[44px]">
            <Save className="w-4 h-4" />
            <span className="hidden xs:inline">{saved ? 'Saved!' : 'Save'}</span>
          </button>
          {editedSections && (
            <button onClick={handleDownloadPDF} className="btn-secondary text-sm flex items-center gap-1.5 min-h-[44px]">
              <Download className="w-4 h-4" />
              <span className="hidden xs:inline">CV PDF</span>
            </button>
          )}
          {coverLetter && (
            <button onClick={handleDownloadCoverLetterPDF} className="btn-secondary text-sm flex items-center gap-1.5 min-h-[44px]">
              <FileText className="w-4 h-4" />
              <span className="hidden xs:inline">Letter PDF</span>
            </button>
          )}
          <button onClick={handleMarkApplied} className="btn-primary text-sm flex items-center gap-1.5 min-h-[44px]">
            <FileCheck className="w-4 h-4" />
            <span className="hidden xs:inline">Mark Applied</span>
          </button>
        </div>
      </div>

      {analysis && <div className="mb-6"><ScoreCard analysis={analysis} /></div>}

      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {[
          { key: 'cv',    label: 'Tailored CV'    },
          { key: 'cover', label: 'Cover Letter'   },
          { key: 'notes', label: 'Notes'          },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${tab === t.key ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="card flex items-center gap-3 mb-4 text-brand-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">{step}</span>
        </div>
      )}

      {/* CV tab */}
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
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-gray-500">Review each section. Green = included in final CV.</p>
                <button
                  onClick={handleTailorCV}
                  disabled={loading}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                  title="Re-generate with AI"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retailor
                </button>
              </div>
              <BulletEditor
                sections={tailored.sections}
                onChange={setEditedSections}
              />
            </div>
          )}
        </div>
      )}

      {/* Cover Letter tab */}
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
            <div>
              <CoverLetter
                text={coverLetter}
                onChange={setCoverLetter}
                candidateName={(() => {
                  const { candidateName } = extractContact(app.masterCV?.content || '')
                  return candidateName !== 'Applicant' ? candidateName : (app.masterCV?.name || 'Applicant')
                })()}
                email={extractContact(app.masterCV?.content || '').email}
                phone={extractContact(app.masterCV?.content || '').phone}
                jobTitle={app.jobTitle !== 'Unknown Position' ? app.jobTitle : ''}
                company={app.company !== 'Unknown Company' ? app.company : ''}
              />
              <div className="mt-3 flex justify-end">
                <button onClick={handleGenerateCoverLetter} disabled={loading} className="btn-secondary text-xs flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" /> Regenerate
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Notes tab */}
      {tab === 'notes' && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <StickyNote className="w-4 h-4 text-gray-400" />
            <h3 className="font-medium text-sm">Application Notes</h3>
          </div>
          <textarea
            className="textarea min-h-[200px] text-sm"
            placeholder="Interview notes, contact info, follow-up dates, links..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />
          <div className="mt-3 flex justify-end">
            <button onClick={handleSaveNotes} className="btn-primary text-sm">
              {notesSaved ? 'Saved!' : 'Save Notes'}
            </button>
          </div>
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
