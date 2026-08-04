import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, Type, Loader2, Image } from 'lucide-react'
import { cvApi } from '../api'

export default function CVUpload({ onSelect, selectedCV }) {
  const [mode, setMode] = useState('upload') // 'upload' | 'image' | 'text'
  const [savedCVs, setSavedCVs] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const imageInputRef = useRef(null)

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
      if (item.type.startsWith('image/')) {
        handleImageFile(item.getAsFile())
        break
      }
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

  return (
    <div className="card">
      <h2 className="font-semibold text-lg mb-4">Your Master CV</h2>
      {selectedCV ? (
        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">{selectedCV.name}</p>
              <p className="text-xs text-green-600">CV loaded</p>
            </div>
          </div>
          <button onClick={() => onSelect(null)} className="text-sm text-gray-500 hover:text-gray-700">Change</button>
        </div>
      ) : (
        <>
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => { setMode('upload'); loadSavedCVs(); }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${mode === 'upload' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Upload className="w-4 h-4 inline mr-1" /> File
            </button>
            <button
              onClick={() => setMode('image')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${mode === 'image' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Image className="w-4 h-4 inline mr-1" /> Picture
            </button>
            <button
              onClick={() => setMode('text')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${mode === 'text' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              <Type className="w-4 h-4 inline mr-1" /> Text
            </button>
          </div>

          {mode === 'upload' && (
            <div>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-colors">
                {loading ? (
                  <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">Click to upload PDF or DOCX</span>
                  </>
                )}
                <input type="file" accept=".pdf,.docx" onChange={handleFileUpload} className="hidden" disabled={loading} />
              </label>
              {savedCVs.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">Or select a saved CV:</p>
                  <div className="space-y-1">
                    {savedCVs.map((cv) => (
                      <button
                        key={cv.id}
                        onClick={() => onSelect(cv)}
                        className="w-full text-left p-2 rounded hover:bg-gray-50 text-sm flex items-center gap-2"
                      >
                        <FileText className="w-4 h-4 text-gray-400" />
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
              className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-lg cursor-pointer transition-colors outline-none
                ${dragOver ? 'border-brand-400 bg-brand-50' : 'border-gray-300 hover:border-brand-400 hover:bg-brand-50'}`}
              onClick={() => !loading && imageInputRef.current?.click()}
            >
              {loading ? (
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-500 mx-auto mb-2" />
                  <p className="text-sm text-brand-600">{loadingMsg}</p>
                </div>
              ) : (
                <>
                  <Image className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 text-center">
                    Click to upload, drag & drop,<br />
                    or <span className="text-brand-600 font-medium">Ctrl+V</span> to paste a screenshot
                  </p>
                  <p className="text-xs text-gray-400 mt-1">AI will extract the CV text automatically</p>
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
              <button onClick={handleTextSave} disabled={loading || !text.trim()} className="btn-primary w-full">
                {loading ? 'Saving...' : 'Save & Use This CV'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
