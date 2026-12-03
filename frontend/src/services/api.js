import axios from 'axios'

const AUTH_TOKEN_KEY = 'cloud_paste_auth_token'

export function getStoredAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getStoredAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function normalizeApiError(error) {
  if (error?.response) {
    const { status, data } = error.response
    const code = data?.error?.code || 'REQUEST_FAILED'
    const message = data?.error?.message || 'An unexpected error occurred.'
    return {
      status,
      code,
      message,
      data: data?.data ?? null,
    }
  }

  if (error?.request) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the Cloud Paste server. Please verify the backend is running.',
      data: null,
    }
  }

  return {
    status: 0,
    code: 'CLIENT_ERROR',
    message: error?.message || 'Something went wrong.',
    data: null,
  }
}

export async function checkHealth() {
  const response = await apiClient.get('/health')
  return response.data.data
}

export async function registerUser(payload) {
  const response = await apiClient.post('/auth/register', payload)
  return response.data.data
}

export async function loginUser(payload) {
  const response = await apiClient.post('/auth/login', payload)
  return response.data.data
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me')
  return response.data.data.user
}

export async function createSnippet(payload) {
  const response = await apiClient.post('/snippets', payload)
  return response.data.data
}

export async function getSnippet(id) {
  const response = await apiClient.get(`/snippets/${encodeURIComponent(id)}`)
  return response.data.data
}

export async function unlockSnippet(id, password) {
  const response = await apiClient.post(`/snippets/${encodeURIComponent(id)}/unlock`, {
    password,
  })
  return response.data.data
}

export async function getMySnippets() {
  const response = await apiClient.get('/snippets/mine')
  return response.data.data.snippets
}

export async function saveSnippetToAccount(id) {
  const response = await apiClient.post(`/snippets/${encodeURIComponent(id)}/save`)
  return response.data.data
}

export async function unsaveSnippetFromAccount(id) {
  const response = await apiClient.delete(`/snippets/${encodeURIComponent(id)}/save`)
  return response.data.data
}

export async function deleteSnippet(id, deletionToken) {
  const headers = deletionToken ? { 'X-Deletion-Token': deletionToken } : {}
  const response = await apiClient.delete(`/snippets/${encodeURIComponent(id)}`, {
    headers,
  })
  return response.data.data
}
