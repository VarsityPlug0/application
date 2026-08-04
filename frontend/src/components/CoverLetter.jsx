import { useState } from 'react'
import { Copy, Check, Download, ChevronDown } from 'lucide-react'
import { jsPDF } from 'jspdf'

const DESIGNS = [
  { id: 'classic',   label: 'Classic',   preview: '#1e3a5f' },
  { id: 'modern',    label: 'Modern',    preview: '#0f766e' },
  { id: 'minimal',   label: 'Minimal',   preview: '#1c1c1c' },
  { id: 'executive', label: 'Executive', preview: '#6b1a2e' },
  { id: 'corporate', label: 'Corporate', preview: '#374151' },
]

function generatePDF({ text, design, candidateName, email, phone, jobTitle, company }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const mL = 22, mR = 22, maxW = pageW - mL - mR
  const date = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })

  const STYLES = {
    classic:   { headerBg: [30,58,95],   accent: [52,100,160],  light: [220,235,250], text: [25,25,25],  gray: [100,100,100], footerBg: [245,247,250] },
    modern:    { headerBg: [15,118,110], accent: [20,160,148],  light: [212,243,240], text: [20,20,20],  gray: [90,110,108],  footerBg: [240,250,249] },
    minimal:   { headerBg: [28,28,28],   accent: [80,80,80],   light: [230,230,230], text: [20,20,20],  gray: [110,110,110], footerBg: [245,245,245] },
    executive: { headerBg: [107,26,46],  accent: [160,40,65],  light: [248,220,228], text: [30,15,20],  gray: [120,80,90],   footerBg: [250,242,244] },
    corporate: { headerBg: [55,65,81],   accent: [100,116,139],light: [226,232,240], text: [25,25,30],  gray: [100,100,110], footerBg: [244,246,248] },
  }

  const s = STYLES[design] || STYLES.classic
  let y = 0

  doc.setFillColor(...s.headerBg)
  doc.rect(0, 0, pageW, 46, 'F')
  doc.setFillColor(...s.accent)
  doc.rect(0, 46, pageW, 2, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(255, 255, 255)
  doc.text(candidateName.toUpperCase(), pageW / 2, 18, { align: 'center' })

  const contactParts = [email, phone].filter(Boolean)
  if (contactParts.length) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(200, 225, 245)
    doc.text(contactParts.join('   |   '), pageW / 2, 28, { align: 'center' })
  }

  doc.setFont('helvetica', 'italic')
  doc.setFontSize(9)
  doc.setTextColor(180, 210, 240)
  doc.text(date, pageW / 2, 38, { align: 'center' })

  y = 58

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...s.text)
  if (company) { doc.text('The Hiring Manager', mL, y); y += 5.5 }
  if (company) { doc.text(company, mL, y); y += 5.5 }
  if (jobTitle) {
    doc.setFont('helvetica', 'italic')
    doc.text(`Re: ${jobTitle}`, mL, y)
    doc.setFont('helvetica', 'normal')
    y += 5.5
  }
  y += 4

  doc.setDrawColor(...s.accent)
  doc.setLineWidth(0.3)
  doc.line(mL, y, pageW - mR, y)
  y += 8

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor(...s.text)
  doc.setLineHeightFactor(1.5)

  const paragraphs = text.split(/\n\n+/).filter(p => p.trim())
  paragraphs.forEach((para, pi) => {
    const lines = doc.splitTextToSize(para.trim(), maxW)
    if (y + lines.length * 6.5 > pageH - 28) { doc.addPage(); y = 22 }
    lines.forEach(ln => { doc.text(ln, mL, y); y += 6 })
    if (pi < paragraphs.length - 1) y += 4
  })

  y += 10
  if (y > pageH - 40) { doc.addPage(); y = 22 }
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...s.text)
  doc.text('Yours sincerely,', mL, y); y += 14

  doc.setDrawColor(...s.accent)
  doc.setLineWidth(0.4)
  doc.line(mL, y, mL + 55, y); y += 5

  doc.setFont('helvetica', 'bold')
  doc.text(candidateName, mL, y); y += 5
  if (email) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...s.gray)
    doc.text(email, mL, y)
  }

  const totalPages = doc.internal.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)
    doc.setFillColor(...s.footerBg)
    doc.rect(0, pageH - 12, pageW, 12, 'F')
    doc.setDrawColor(...s.accent)
    doc.setLineWidth(0.2)
    doc.line(0, pageH - 12, pageW, pageH - 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...s.gray)
    doc.text(candidateName, mL, pageH - 5)
    if (jobTitle) doc.text(`Application: ${jobTitle}`, pageW / 2, pageH - 5, { align: 'center' })
    if (totalPages > 1) doc.text(`${p} / ${totalPages}`, pageW - mR, pageH - 5, { align: 'right' })
  }

  const fname = `Cover Letter - ${candidateName}${jobTitle ? ' - ' + jobTitle : ''}.pdf`.replace(/[<>:"/\\|?*]/g, '-')
  doc.save(fname)
}

export default function CoverLetter({ text, onChange, candidateName, email, phone, jobTitle, company }) {
  const [copied, setCopied]         = useState(false)
  const [design, setDesign]         = useState('classic')
  const [showDesigns, setShowDesigns] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const download = () => {
    generatePDF({ text, design, candidateName: candidateName || 'Applicant', email, phone, jobTitle, company })
  }

  const activeDesign = DESIGNS.find(d => d.id === design)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 className="font-semibold text-slate-100">Cover Letter</h3>
        <div className="flex items-center gap-2">
          <button onClick={copy} className="btn-secondary text-sm flex items-center gap-1.5">
            {copied
              ? <><Check className="w-4 h-4 text-emerald-400" /> Copied</>
              : <><Copy className="w-4 h-4" /> Copy</>
            }
          </button>

          <div className="relative">
            <button
              onClick={() => setShowDesigns(p => !p)}
              className="btn-secondary text-sm flex items-center gap-1.5"
            >
              <span className="w-3 h-3 rounded-full shrink-0 border border-white/20" style={{ background: activeDesign?.preview }} />
              {activeDesign?.label}
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>
            {showDesigns && (
              <div className="absolute right-0 top-10 z-20 bg-slate-900 border border-white/10 rounded-xl shadow-2xl p-1.5 w-44">
                {DESIGNS.map(d => (
                  <button
                    key={d.id}
                    onClick={() => { setDesign(d.id); setShowDesigns(false) }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                      design === d.id
                        ? 'bg-indigo-500/20 text-indigo-300'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20" style={{ background: d.preview }} />
                    {d.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={download} className="btn-primary text-sm flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>
      <textarea
        className="textarea"
        rows={14}
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
