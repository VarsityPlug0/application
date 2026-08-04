import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const cvApi = {
  upload: (formData) => api.post('/cv/upload', formData),
  uploadImage: (formData) => api.post('/cv/image', formData),
  saveText: (name, content) => api.post('/cv/text', { name, content }),
  list: () => api.get('/cv'),
  get: (id) => api.get(`/cv/${id}`),
  delete: (id) => api.delete(`/cv/${id}`),
}

export const jobsApi = {
  scrape: (url) => api.post('/jobs/scrape', { url }),
}

export const aiApi = {
  analyze: (cvId, jobDescription) => api.post('/ai/analyze', { cvId, jobDescription }),
  tailor: (cvId, jobDescription, matchAnalysis) =>
    api.post('/ai/tailor', { cvId, jobDescription, matchAnalysis }),
  coverLetter: (cvId, jobDescription, jobTitle, company) =>
    api.post('/ai/cover-letter', { cvId, jobDescription, jobTitle, company }),
  chat: (sections, message, history, jobDescription) =>
    api.post('/ai/chat', { sections, message, history, jobDescription }),
}

export const applicationsApi = {
  list: () => api.get('/applications'),
  get: (id) => api.get(`/applications/${id}`),
  create: (data) => api.post('/applications', data),
  update: (id, data) => api.put(`/applications/${id}`, data),
  delete: (id) => api.delete(`/applications/${id}`),
}
