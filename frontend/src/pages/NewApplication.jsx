import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Zap } from 'lucide-react'
import CVUpload from '../components/CVUpload'
import JobInput from '../components/JobInput'
import PhotoUpload from '../components/PhotoUpload'
import { aiApi, applicationsApi } from '../api'

export default function NewApplication() {
  const navigate = useNavigate()
  const [selectedCV, setSelectedCV] = useState(null)
  const [jobData, setJobData]       = useState(null)
  const [photo, setPhoto]           = useState(null)
  const [loading, setLoading]       = useState(false)
  const [step, setStep]             = useState('')

  const canAnalyze = selectedCV && jobData?.description?.trim().length > 50

  const handleAnalyze = async () => {
    if (!canAnalyze) return
    setLoading(true)
    try {
      setStep('Creating application...')
      const { data: app } = await applicationsApi.create({
        jobTitle: jobData.title || 'Unknown Position',
        company: jobData.company || 'Unknown Company',
        jobUrl: jobData.url || '',
        jobDescription: jobData.description,
        masterCVId: selectedCV.id,
      })

      setStep('Analyzing CV match...')
      const { data: analysis } = await aiApi.analyze(selectedCV.id, jobData.description)

      // Save match score and photo server-side (no localStorage)
      await applicationsApi.update(app.id, {
        matchScore: analysis.score,
        ...(photo ? { photoData: photo } : {}),
      })

      navigate(`/review/${app.id}`, { state: { analysis, jobData, cvId: selectedCV.id } })
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
      setStep('')
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">New Application</h1>
      <p className="text-gray-500 mb-6">Upload your CV and add the job posting to get a tailored application.</p>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <CVUpload onSelect={setSelectedCV} selectedCV={selectedCV} />
        <JobInput onJobLoaded={setJobData} />
      </div>

      <div className="mb-6">
        <PhotoUpload photo={photo} onPhotoChange={setPhoto} />
      </div>

      {canAnalyze && (
        <div className="text-center">
          <button onClick={handleAnalyze} disabled={loading} className="btn-primary px-8 py-3 text-base inline-flex items-center gap-2">
            {loading ? (
              <><Loader2 className="w-5 h-5 animate-spin" />{step || 'Analyzing...'}</>
            ) : (
              <><Zap className="w-5 h-5" />Analyze & Tailor CV</>
            )}
          </button>
          <p className="text-gray-400 text-sm mt-2">This will analyze your CV match and prepare tailored sections.</p>
        </div>
      )}
    </div>
  )
}
