import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, Type, Loader2, Image, CheckCircle2 } from 'lucide-react'
import { cvApi } from '../api'

export default function CVUpload({ onSelect, selectedCV }) {
  const [mode, setMode]         = useState('upload')
  const [savedCVs, setSavedCVs] = useState([])
  const [loading, setLoading]   = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [text, setText]         = useState('')
  const [name, setName]         = useState('')
  const [loaded, setLoaded]     = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const imageInputRef           = useRef(null)

  const loadSavedCVs = async () => {
    if (loaded) return
    const { data } = await cvApi.list()
    setSavedCVs(data)
    setLoaded(true)
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      formData.append('name', file.name.replace(/\.[^/.]+$/, ''))
      const { data } = await cvApi.upload(formData)
      onSelect(data)
      setSavedCVs((prev) => [data, ...prev])
    } catch (err) {
      alert('Upload failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleImageFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setLoading(true)
    setLoadingMsg('Extracting CV text from image...')
    try {
      const formData = new FormData()
      formData.append('cv', file)
      formData.append('name', 'CV from Image')
      const { data } = await cvApi.uploadImage(formData)
      onSelect(data)
      setSavedCVs((prev) => [data, ...prev])
    } catch (err) {
      alert('Image extraction failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
      setLoadingMsg('')
    }
  }, [onSelect])

  const handleImagePaste = useCallback((e) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) { handleImageFile(item.getAsFile()); break }
    }
  }, [handleImageFile])

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file?.type.startsWith('image/')) handleImageFile(file)
  }

  const handleTextSave = async () => {
    if (!text.trim()) return
    setLoading(true)
    try {
      const { data } = await cvApi.saveText(name || 'My CV', text)
      onSelect({ ...data, content: text })
      setSavedCVs((prev) => [data, ...prev])
    } catch (err) {
      alert('Save failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const TAB_CLS = (active) =>
    `flex-1 py-2 rounded-lg text-sm font-medium border transition-all flex items-center justify-center gap-1.5 ${
      active
        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
        : 'text-slate-500 hover:text-slate-300 border-white/[0.05] hover:border-white/10'
    }`

  return (
    <div className="card">
      <h2 className="font-semibold text-slate-100 mb-4">Your Master CV</h2>

      {selectedCV ? (
        <div className="flex items-center justify-between p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-medium text-slate-100 text-sm">{selectedCV.name}</p>
              <p className="text-xs text-emerald-400">CV loaded</p>
            </div>
          </div>
          <button onClick={() => onSelect(null)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
            Change
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2 mb-4">
            <button onClick={() => { setMode('upload'); loadSavedCVs() }} className={TAB_CLS(mode === 'upload')}>
              <Upload className="w-3.5 h-3.5" /> File
            </button>
            <button onClick={() => setMode('image')} className={TAB_CLS(mode === 'image')}>
              <Image className="w-3.5 h-3.5" /> Picture
            </button>
            <button onClick={() => setMode('text')} className={TAB_CLS(mode === 'text')}>
              <Type className="w-3.5 h-3.5" /> Text
            </button>
          </div>

          {mode === 'upload' && (
            <div>
              <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                loading ? 'border-indigo-500/40 bg-indigo-500/5' : 'border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5'
              }`}>
                {loading ? (
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
                ) : (
                  <>
                    <Upload className="w-7 h-7 text-slate-600 mb-2" />
                    <span className="text-sm text-slate-500">Click to upload PDF or DOCX</span>
                  </>
                )}
                <input type="file" accept=".pdf,.docx" onChange={handleFileUpload} className="hidden" disabled={loading} />
              </label>

              {savedCVs.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-600 mb-2">Or select a saved CV:</p>
                  <div className="space-y-1">
                    {savedCVs.map((cv) => (
                      <button
                        key={cv.id}
                        onClick={() => onSelect(cv)}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5 text-sm text-slate-400 hover:text-slate-200 flex items-center gap-2 transition-colors"
                      >
                        <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                        {cv.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'image' && (
            <div
              onPaste={handleImagePaste}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              tabIndex={0}
              className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-all outline-none ${
                dragOver
                  ? 'border-indigo-500/60 bg-indigo-500/10'
                  : 'border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5'
              }`}
              onClick={() => !loading && imageInputRef.current?.click()}
            >
              {loading ? (
                <div className="text-center">
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-400 mx-auto mb-2" />
                  <p className="text-sm text-indigo-400">{loadingMsg}</p>
                </div>
              ) : (
                <>
                  <Image className="w-7 h-7 text-slate-600 mb-2" />
                  <p className="text-sm text-slate-500 text-center">
                    Click, drag & drop, or <span className="text-indigo-400 font-medium">Ctrl+V</span> to paste
                  </p>
                  <p className="text-xs text-slate-600 mt-1">AI will extract the CV text automatically</p>
                </>
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageFile(e.target.files[0])}
              />
            </div>
          )}

          {mode === 'text' && (
            <div className="space-y-3">
              <input
                className="input"
                placeholder="CV Name (e.g. IT Support CV)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <textarea
                className="textarea"
                rows={8}
                placeholder="Paste your CV content here..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button onClick={handleTextSave} disabled={loading || !text.trim()} className="btn-primary w-full disabled:opacity-40">
                {loading ? 'Saving...' : 'Save & Use This CV'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
