import { create } from 'zustand'
import { useEffect } from 'react'
import type {
  User,
  Simulation,
  Warning,
  Report,
  Approval,
  Recommendation,
  AnalyticsData,
  MonitorData,
  SimulationLog,
  WarningThreshold,
} from '@/types'
import { api } from '@/services/api'
import { io, Socket } from 'socket.io-client'

interface AppState {
  currentUser: User | null
  users: User[]
  simulations: Simulation[]
  warnings: Warning[]
  reports: Report[]
  approvals: Approval[]
  recommendations: Recommendation[]
  analytics: AnalyticsData | null
  monitorData: MonitorData[]
  simulationLogs: SimulationLog[]
  warningThresholds: WarningThreshold[]
  socket: Socket | null
  isLoading: boolean
  error: string | null

  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  fetchSimulations: (params?: { status?: string; riverSection?: string }) => Promise<void>
  fetchSimulationDetail: (id: string) => Promise<any>
  createSimulation: (formData: FormData) => Promise<Simulation>
  startSimulation: (id: string) => Promise<void>
  stopSimulation: (id: string) => Promise<void>
  fetchWarnings: (params?: { status?: string; level?: string }) => Promise<void>
  handleWarning: (id: string, data: any) => Promise<void>
  fetchApprovals: (params?: { status?: string; level?: number }) => Promise<void>
  handleApproval: (id: string, data: any) => Promise<void>
  fetchRecommendations: (params?: { riverSection?: string }) => Promise<void>
  applyRecommendation: (id: string, simulationId?: string) => Promise<void>
  fetchAnalytics: () => Promise<void>
  fetchThresholds: () => Promise<void>
  updateThreshold: (id: string, data: any) => Promise<void>
  initSocket: () => void
  disconnectSocket: () => void
}

export const useStore = create<AppState>((set, get) => ({
  currentUser: null,
  users: [],
  simulations: [],
  warnings: [],
  reports: [],
  approvals: [],
  recommendations: [],
  analytics: null,
  monitorData: [],
  simulationLogs: [],
  warningThresholds: [],
  socket: null,
  isLoading: false,
  error: null,

  login: async (username, password) => {
    try {
      set({ isLoading: true, error: null })
      const result = await api.auth.login(username, password)
      set({ currentUser: result.user, isLoading: false })

      localStorage.setItem('token', result.token)
      localStorage.setItem('userId', result.user.id)

      get().initSocket()
      return true
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
      return false
    }
  },

  logout: async () => {
    try {
      await api.auth.logout()
    } catch (e) {
    }
    localStorage.removeItem('token')
    localStorage.removeItem('userId')
    get().disconnectSocket()
    set({ currentUser: null })
  },

  fetchSimulations: async (params) => {
    try {
      set({ isLoading: true })
      const data = await api.simulations.getAll(params)
      set({ simulations: data, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  fetchSimulationDetail: async (id) => {
    try {
      set({ isLoading: true })
      const data = await api.simulations.getById(id)
      set({
        monitorData: data.monitorData,
        simulationLogs: data.logs,
        warnings: data.warnings,
        approvals: data.approvals,
        isLoading: false,
      })
      return data
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  createSimulation: async (formData) => {
    try {
      set({ isLoading: true })
      const simulation = await api.simulations.create(formData)
      set({ isLoading: false })
      await get().fetchSimulations()
      return simulation
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  startSimulation: async (id) => {
    try {
      await api.simulations.start(id)
      await get().fetchSimulations()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  stopSimulation: async (id) => {
    try {
      await api.simulations.stop(id)
      await get().fetchSimulations()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  fetchWarnings: async (params) => {
    try {
      set({ isLoading: true })
      const data = await api.warnings.getAll(params)
      set({ warnings: data, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  handleWarning: async (id, data) => {
    try {
      await api.warnings.handle(id, data)
      await get().fetchWarnings()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  fetchApprovals: async (params) => {
    try {
      set({ isLoading: true })
      const data = await api.approvals.getAll(params)
      set({ approvals: data, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  handleApproval: async (id, data) => {
    try {
      await api.approvals.handle(id, data)
      await get().fetchApprovals()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  fetchRecommendations: async (params) => {
    try {
      set({ isLoading: true })
      const data = await api.recommendations.getAll(params)
      set({ recommendations: data, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  applyRecommendation: async (id, simulationId) => {
    try {
      await api.recommendations.apply(id, simulationId)
      await get().fetchRecommendations()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  fetchAnalytics: async () => {
    try {
      set({ isLoading: true })
      const data = await api.analytics.get()
      set({ analytics: data, isLoading: false })
    } catch (error: any) {
      set({ error: error.message, isLoading: false })
    }
  },

  fetchThresholds: async () => {
    try {
      const data = await api.thresholds.getAll()
      set({ warningThresholds: data })
    } catch (error: any) {
      set({ error: error.message })
    }
  },

  updateThreshold: async (id, data) => {
    try {
      await api.thresholds.update(id, data)
      await get().fetchThresholds()
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  initSocket: () => {
    const existingSocket = get().socket
    if (existingSocket && existingSocket.connected) {
      return
    }

    const socket = io('http://localhost:3002', {
      transports: ['websocket', 'polling'],
    })

    socket.on('connect', () => {
      console.log('[Socket.IO] 已连接到服务器')
    })

    socket.on('disconnect', () => {
      console.log('[Socket.IO] 已断开连接')
    })

    socket.on('simulation:update', (data: any) => {
      console.log('[Socket.IO] 收到模拟更新:', data)
      set((state) => ({
        simulations: state.simulations.map((s) =>
          s.id === data.id ? { ...s, status: data.status, progress: data.progress } : s
        ),
      }))
    })

    socket.on('monitor:data', (data: any) => {
      set((state) => {
        const newMonitorData = [...state.monitorData, data.data]
        if (newMonitorData.length > 100) {
          newMonitorData.shift()
        }
        return { monitorData: newMonitorData }
      })
    })

    socket.on('warning:new', (warning: Warning) => {
      console.log('[Socket.IO] 收到新预警:', warning)
      set((state) => ({
        warnings: [warning, ...state.warnings],
      }))
    })

    socket.on('simulation:completed', (data: any) => {
      console.log('[Socket.IO] 模拟完成:', data)
      get().fetchSimulations()
      get().fetchApprovals()
    })

    socket.on('system:pause', (data: any) => {
      console.log('[Socket.IO] 系统暂停:', data)
    })

    set({ socket })
  },

  disconnectSocket: () => {
    const socket = get().socket
    if (socket) {
      socket.disconnect()
      set({ socket: null })
    }
  },
}))

export function useInitStore() {
  const { initSocket, fetchSimulations, fetchWarnings, fetchApprovals, currentUser } = useStore()

  useEffect(() => {
    if (currentUser) {
      initSocket()
      fetchSimulations()
      fetchWarnings()
      fetchApprovals()
    }
  }, [currentUser])
}
