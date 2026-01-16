const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

async function request(path: string, opts: RequestInit = {}) {
  const url = `${API_BASE}${path}`
  const token = localStorage.getItem('business_nexus_token')
  const headers: any = { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(url, { ...opts, headers })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.message || 'API error')
  return body
}

export const auth = {
  login: (email: string, password: string, role: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, role }) }),
  register: (name: string, email: string, password: string, role: string) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role }) }),
  forgot: (email: string) => request('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
  reset: (token: string, newPassword: string) => request('/auth/reset', { method: 'POST', body: JSON.stringify({ token, newPassword }) })
}

export const users = {
  me: () => request('/users/me'),
  list: (role?: string) => request(`/users${role ? `?role=${role}` : ''}`),
  get: (id: string) => request(`/users/${id}`),
  update: (id: string, updates: any) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  uploadAvatar: (id: string, file: File) => {
    const url = `${API_BASE}/users/${id}/avatar`
    const token = localStorage.getItem('business_nexus_token')
    const form = new FormData()
    form.append('avatar', file)
    return fetch(url, { method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : undefined }).then(async (r) => {
      if (!r.ok) throw new Error('Upload failed')
      return r.json()
    })
  },
  changePassword: (id: string, currentPassword: string, newPassword: string) => request(`/users/${id}/password`, { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) })
}

export const messages = {
  conversations: (userId: string) => request(`/messages/conversations/${userId}`),
  between: (user1: string, user2: string) => request(`/messages/${user1}/${user2}`),
  send: (senderId: string, receiverId: string, content: string) => request(`/messages`, { method: 'POST', body: JSON.stringify({ senderId, receiverId, content }) })
}

export const dashboard = {
  summary: () => request('/dashboard/summary'),
  metrics: () => request('/dashboard/metrics'),
  userStats: () => request('/dashboard/user-stats')
}

export const collaboration = {
  forEntrepreneur: (entrepreneurId: string) => request(`/collaboration/entrepreneur/${entrepreneurId}`),
  fromInvestor: (investorId: string) => request(`/collaboration/investor/${investorId}`),
  create: (investorId: string, entrepreneurId: string, message: string) => request('/collaboration', { method: 'POST', body: JSON.stringify({ investorId, entrepreneurId, message }) }),
  updateStatus: (requestId: string, status: string) => request(`/collaboration/${requestId}`, { method: 'PUT', body: JSON.stringify({ status }) })
}

export const teams = {
  list: () => request('/teams'),
  get: (id: string) => request(`/teams/${id}`),
  forUser: (userId: string) => request(`/teams/user/${userId}`)
}

export const notifications = {
  list: (userId: string) => request(`/notifications/${userId}`),
  markRead: (id: string) => request(`/notifications/mark-read/${id}`, { method: 'PUT' })
}

export const documents = {
  upload: (file: File) => {
    const url = `${API_BASE}/documents/upload`
    const token = localStorage.getItem('business_nexus_token')
    const form = new FormData()
    form.append('file', file)
    return fetch(url, { method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : undefined }).then(async (r) => {
      if (!r.ok) throw new Error('Upload failed')
      return r.json()
    })
  },
  my: () => request('/documents/my'),
  get: (id: string) => request(`/documents/${id}`),
  share: (id: string) => request(`/documents/share/${id}`, { method: 'PUT' }),
  delete: (id: string) => request(`/documents/${id}`, { method: 'DELETE' }),
  restore: (id: string) => request(`/documents/restore/${id}`, { method: 'PUT' }),
  permanentDelete: (id: string) => request(`/documents/permanent/${id}`, { method: 'DELETE' })
}

export const profile = {
  get: (id: string) => request(`/profile/${id}`),
  update: (id: string, data: any) => request(`/profile/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  addTeamMember: (id: string, member: any) => request(`/profile/${id}/team`, { method: 'POST', body: JSON.stringify(member) }),
  updateTeamMember: (id: string, memberId: string, updates: any) => request(`/profile/${id}/team/${memberId}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteTeamMember: (id: string, memberId: string) => request(`/profile/${id}/team/${memberId}`, { method: 'DELETE' }),
  addDocument: (id: string, doc: any) => request(`/profile/${id}/documents`, { method: 'POST', body: JSON.stringify(doc) }),
  deleteDocument: (id: string, docId: string) => request(`/profile/${id}/documents/${docId}`, { method: 'DELETE' })
}
