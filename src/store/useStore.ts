import { create } from 'zustand'
import type { User, Simulation, Warning, Report, Approval, Recommendation, AnalyticsData, MonitorData, SimulationLog, WarningThreshold } from '@/types'
import { mockUsers, mockSimulations, mockWarnings, mockReports, mockApprovals, mockRecommendations, mockAnalytics, mockSimulationLogs, generateMonitorData, mockWarningThresholds } from '@/data/mockData'

interface AppState {
  currentUser: User | null
  users: User[]
  simulations: Simulation[]
  warnings: Warning[]
  reports: Report[]
  approvals: Approval[]
  recommendations: Recommendation[]
  analytics: AnalyticsData
  monitorData: MonitorData[]
  simulationLogs: SimulationLog[]
  warningThresholds: WarningThreshold[]
  setCurrentUser: (user: User | null) => void
  addSimulation: (simulation: Simulation) => void
  updateSimulation: (id: string, updates: Partial<Simulation>) => void
  addWarning: (warning: Warning) => void
  updateWarning: (id: string, updates: Partial<Warning>) => void
  addReport: (report: Report) => void
  addApproval: (approval: Approval) => void
  updateApproval: (id: string, updates: Partial<Approval>) => void
  updateWarningThreshold: (id: string, value: number) => void
  updateUser: (id: string, updates: Partial<User>) => void
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  users: mockUsers,
  simulations: mockSimulations,
  warnings: mockWarnings,
  reports: mockReports,
  approvals: mockApprovals,
  recommendations: mockRecommendations,
  analytics: mockAnalytics,
  monitorData: generateMonitorData(),
  simulationLogs: mockSimulationLogs,
  warningThresholds: mockWarningThresholds,
  
  setCurrentUser: (user) => set({ currentUser: user }),
  
  addSimulation: (simulation) => 
    set((state) => ({ simulations: [simulation, ...state.simulations] })),
  
  updateSimulation: (id, updates) =>
    set((state) => ({
      simulations: state.simulations.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    })),
  
  addWarning: (warning) =>
    set((state) => ({ warnings: [warning, ...state.warnings] })),
  
  updateWarning: (id, updates) =>
    set((state) => ({
      warnings: state.warnings.map((w) =>
        w.id === id ? { ...w, ...updates } : w
      ),
    })),
  
  addReport: (report) =>
    set((state) => ({ reports: [report, ...state.reports] })),
  
  addApproval: (approval) =>
    set((state) => ({ approvals: [approval, ...state.approvals] })),
  
  updateApproval: (id, updates) =>
    set((state) => ({
      approvals: state.approvals.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      ),
    })),
  
  updateWarningThreshold: (id, value) =>
    set((state) => ({
      warningThresholds: state.warningThresholds.map((t) =>
        t.id === id ? { ...t, value } : t
      ),
    })),
  
  updateUser: (id, updates) =>
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, ...updates } : u
      ),
    })),
  
  login: async (username, password) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    const user = mockUsers.find((u) => u.username === username)
    if (user && password === '123456') {
      set({ currentUser: user })
      return true
    }
    return false
  },
  
  logout: () => {
    set({ currentUser: null })
  },
}))
