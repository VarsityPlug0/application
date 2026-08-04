import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Attach JWT to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('cv_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401, clear token and redirect to login
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('cv_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  register: (email, name, password) => api.post('/auth/register', { email, name, password }),
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
}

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

export const adminApi = {
  stats: () => api.get('/admin/stats'),
  users: () => api.get('/admin/users'),
  updateRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  applications: () => api.get('/admin/applications'),
}
