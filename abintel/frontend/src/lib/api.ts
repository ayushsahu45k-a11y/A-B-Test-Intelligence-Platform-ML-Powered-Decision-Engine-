/**
 * ABIntel API Client
 * Type-safe REST API wrapper with caching and error handling
 */
import axios, { AxiosError } from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'

export const api = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Auth interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('abintel_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('abintel_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ─── Types ───────────────────────────────────────────────
export interface Experiment {
  id: string
  name: string
  description?: string
  hypothesis?: string
  status: 'running' | 'paused' | 'completed'
  category: string
  conversions_a: number
  visitors_a: number
  conversions_b: number
  visitors_b: number
  baseline_rate: number
  mde: number
  created_at: string
  owner_id: string
  daily_visitors: number
  baseline_revenue: number
}

export interface MLDecision {
  experiment_id: string
  prob_a_wins: number
  prob_b_wins: number
  expected_uplift_pct: number
  posterior_rate_a: number
  posterior_rate_b: number
  credible_interval_a: [number, number]
  credible_interval_b: [number, number]
  decision: 'scale_variant_b' | 'stop_test' | 'continue' | 'insufficient_data'
  decision_confidence: number
  decision_reason: string
  roi_annual_estimate: number
  daily_revenue_impact: number
  expected_loss_a: number
  expected_loss_b: number
  model_version: string
  computed_at: string
}

export interface CreateExperimentPayload {
  name: string
  description?: string
  hypothesis: string
  category: string
  baseline_rate: number
  minimum_detectable_effect: number
  expected_daily_visitors: number
  baseline_revenue_per_conversion: number
}

export interface PredictPayload {
  conversions_a: number
  visitors_a: number
  conversions_b: number
  visitors_b: number
  baseline_revenue?: number
  daily_visitors?: number
}

// ─── Experiments API ─────────────────────────────────────
export const experimentsApi = {
  list: (params?: { status?: string; category?: string }) =>
    api.get<Experiment[]>('/experiments', { params }).then(r => r.data),

  get: (id: string) =>
    api.get<Experiment>(`/experiments/${id}`).then(r => r.data),

  create: (payload: CreateExperimentPayload) =>
    api.post<Experiment>('/experiments', payload).then(r => r.data),

  update: (id: string, payload: Partial<Experiment>) =>
    api.patch<Experiment>(`/experiments/${id}`, payload).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/experiments/${id}`).then(r => r.data),

  getDecision: (id: string) =>
    api.get<MLDecision>(`/experiments/${id}/decision`).then(r => r.data),

  recordEvent: (id: string, variant: 'A' | 'B', converted: boolean, userId?: string) =>
    api.post(`/experiments/${id}/events`, { variant, converted, user_id: userId }).then(r => r.data),

  getSampleSize: (id: string) =>
    api.get(`/experiments/${id}/sample-size`).then(r => r.data),

  updateStatus: (id: string, status: string) =>
    api.patch(`/experiments/${id}/status`, null, { params: { status } }).then(r => r.data),
}

// ─── ML Engine API ───────────────────────────────────────
export const mlApi = {
  predict: (payload: PredictPayload) =>
    api.post('/ml/predict', payload).then(r => r.data),

  modelInfo: () =>
    api.get('/ml/model-info').then(r => r.data),

  driftStatus: () =>
    api.get('/ml/drift').then(r => r.data),
}

// ─── Analytics API ───────────────────────────────────────
export const analyticsApi = {
  overview: () =>
    api.get('/analytics/overview').then(r => r.data),

  timeSeries: (days: number = 30) =>
    api.get('/analytics/time-series', { params: { days } }).then(r => r.data),

  funnel: () =>
    api.get('/analytics/funnel').then(r => r.data),
}

// ─── Auth API ────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),

  register: (email: string, password: string) =>
    api.post('/auth/register', { email, password }).then(r => r.data),

  me: () =>
    api.get('/auth/me').then(r => r.data),
}

// ─── WebSocket ───────────────────────────────────────────
export function createExperimentSocket(
  experimentId: string,
  onUpdate: (data: any) => void
): WebSocket {
  const ws = new WebSocket(`${WS_BASE}/ws/${experimentId}`)
  ws.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data)
      onUpdate(data)
    } catch {}
  }
  ws.onerror = (e) => console.error('WS error:', e)
  return ws
}
