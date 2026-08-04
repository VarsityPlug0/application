import { useState, useRef, useCallback } from 'react'
import { Camera, X, Upload } from 'lucide-react'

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
      if (item.type.startsWith('image/')) {
        processFile(item.getAsFile())
        break
      }
    }
  }, [])

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    processFile(e.dataTransfer.files[0])
  }

  return (
    <div className="card">
      <h2 className="font-semibold text-lg mb-4">Profile Photo <span className="text-gray-400 text-sm font-normal">(optional)</span></h2>

      {photo ? (
        <div className="flex items-center gap-4">
          <img src={photo} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-brand-200" />
          <div>
            <p className="text-sm text-gray-600 mb-2">Photo will appear in your PDF</p>
            <button onClick={() => onPhotoChange(null)} className="text-sm text-red-500 hover:text-red-700 flex items-center gap-1">
              <X className="w-3 h-3" /> Remove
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
          className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors outline-none
            ${dragging ? 'border-brand-400 bg-brand-50' : 'border-gray-300 hover:border-brand-400 hover:bg-brand-50'}`}
          onClick={() => inputRef.current?.click()}
        >
          <Camera className="w-8 h-8 text-gray-400 mb-2" />
          <p className="text-sm text-gray-500 text-center">
            Click to upload, drag & drop,<br />or <span className="text-brand-600 font-medium">Ctrl+V</span> to paste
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
