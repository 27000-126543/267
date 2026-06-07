import type {
  User,
  Simulation,
  Warning,
  Approval,
  Recommendation,
  AnalyticsData,
  MonitorData,
  SimulationLog,
  WarningThreshold,
} from '@/types'

const API_BASE = 'http://localhost:3001/api'

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  const result: ApiResponse<T> = await response.json()

  if (!result.success) {
    throw new Error(result.message || '请求失败')
  }

  return result.data
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    logout: () =>
      request('/auth/logout', { method: 'POST' }),
    getCurrentUser: () =>
      request<User>('/auth/me'),
  },

  simulations: {
    getAll: (params?: { status?: string; riverSection?: string }) => {
      const query = new URLSearchParams()
      if (params?.status) query.set('status', params.status)
      if (params?.riverSection) query.set('riverSection', params.riverSection)
      return request<Simulation[]>(`/simulations?${query.toString()}`)
    },
    getById: (id: string) =>
      request<{
        simulation: Simulation
        logs: SimulationLog[]
        monitorData: MonitorData[]
        warnings: Warning[]
        approvals: Approval[]
      }>(`/simulations/${id}`),
    create: (formData: FormData) =>
      request<Simulation>('/simulations', {
        method: 'POST',
        body: formData,
        headers: {},
      }),
    start: (id: string) =>
      request<Simulation>(`/simulations/${id}/start`, { method: 'POST' }),
    stop: (id: string) =>
      request(`/simulations/${id}/stop`, { method: 'POST' }),
    getMonitorData: (id: string) =>
      request<MonitorData[]>(`/simulations/${id}/monitor`),
    getLogs: (id: string) =>
      request<SimulationLog[]>(`/simulations/${id}/logs`),
  },

  warnings: {
    getAll: (params?: { status?: string; level?: string; simulationId?: string }) => {
      const query = new URLSearchParams()
      if (params?.status) query.set('status', params.status)
      if (params?.level) query.set('level', params.level)
      if (params?.simulationId) query.set('simulationId', params.simulationId)
      return request<Warning[]>(`/warnings?${query.toString()}`)
    },
    getById: (id: string) =>
      request<{ warning: Warning; simulation?: Simulation }>(`/warnings/${id}`),
    handle: (id: string, data: { status: string; reviewComment?: string; applyAdjustment?: boolean }) =>
      request<Warning>(`/warnings/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },

  thresholds: {
    getAll: () => request<WarningThreshold[]>('/thresholds'),
    update: (id: string, data: { value?: number; enabled?: boolean }) =>
      request<WarningThreshold>(`/thresholds/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },

  approvals: {
    getAll: (params?: { status?: string; level?: number }) => {
      const query = new URLSearchParams()
      if (params?.status) query.set('status', params.status)
      if (params?.level) query.set('level', String(params.level))
      return request<any[]>(`/approvals?${query.toString()}`)
    },
    getById: (id: string) =>
      request<{ approval: Approval; simulation?: Simulation; approver?: User }>(`/approvals/${id}`),
    handle: (id: string, data: { status: string; comment?: string }) =>
      request<Approval>(`/approvals/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    getBySimulation: (simulationId: string) =>
      request<any[]>(`/simulations/${simulationId}/approvals`),
  },

  recommendations: {
    getAll: (params?: { riverSection?: string }) => {
      const query = new URLSearchParams()
      if (params?.riverSection) query.set('riverSection', params.riverSection)
      return request<Recommendation[]>(`/recommendations?${query.toString()}`)
    },
    getById: (id: string) => request<Recommendation>(`/recommendations/${id}`),
    apply: (id: string, simulationId?: string) =>
      request<Recommendation>(`/recommendations/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ simulationId }),
      }),
  },

  analytics: {
    get: () => request<AnalyticsData & { warningTypeDistribution: any[]; responseTimeDistribution: any[] }>('/analytics'),
    getDailyReport: () => request<any>('/analytics/daily-report'),
  },

  system: {
    getStatus: () =>
      request<{
        isPaused: boolean
        pauseReason: string
        activeSimulations: number
        totalSimulations: number
        pendingWarnings: number
        pendingApprovals: number
      }>('/system/status'),
    resume: () => request('/system/resume', { method: 'POST' }),
  },
}

export default api
