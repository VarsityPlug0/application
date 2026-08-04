import { useState, useRef, useCallback } from 'react'
import { Camera, X } from 'lucide-react'

export default function PhotoUpload({ photo, onPhotoChange }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const processFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => onPhotoChange(e.target.result)
    reader.readAsDataURL(file)
  }

  const handlePaste = useCallback((e) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) { processFile(item.getAsFile()); break }
    }
  }, [])

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    processFile(e.dataTransfer.files[0])
  }

  return (
    <div className="card">
      <h2 className="font-semibold text-slate-100 mb-4">
        Profile Photo <span className="text-slate-600 text-sm font-normal">(optional)</span>
      </h2>

      {photo ? (
        <div className="flex items-center gap-4">
          <img src={photo} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-indigo-500/40" />
          <div>
            <p className="text-sm text-slate-400 mb-2">Photo will appear in your PDF</p>
            <button
              onClick={() => onPhotoChange(null)}
              className="text-sm text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          onPaste={handlePaste}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          tabIndex={0}
          className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all outline-none ${
            dragging
              ? 'border-indigo-500/60 bg-indigo-500/10'
              : 'border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5'
          }`}
          onClick={() => inputRef.current?.click()}
        >
          <Camera className="w-7 h-7 text-slate-600 mb-2" />
          <p className="text-sm text-slate-500 text-center">
            Click, drag & drop, or <span className="text-indigo-400 font-medium">Ctrl+V</span> to paste
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => processFile(e.target.files[0])}
          />
        </div>
      )}
    </div>
  )
}
