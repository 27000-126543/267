export type SimulationStatus =
  | 'pending'
  | 'meshing'
  | 'initializing'
  | 'flow_calc'
  | 'sediment_calc'
  | 'bed_evolution'
  | 'completed'
  | 'error'

export type WarningLevel = 'info' | 'warning' | 'danger' | 'critical'

export type WarningType =
  | 'sediment_concentration'
  | 'erosion_rate'
  | 'channel_shift'
  | 'levee_threat'
  | 'abnormal_pit'

export type UserRole =
  | 'engineer'
  | 'expert'
  | 'chief'
  | 'manager'
  | 'scientist'
  | 'admin'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface User {
  id: string
  username: string
  name: string
  email: string
  role: UserRole
  department: string
  status: 'active' | 'inactive'
  avatar?: string
}

export interface SimulationParameters {
  simulationDuration: number
  timeStep: number
  gridResolution: number
  sedimentLayers: number
  turbulenceModel: string
  roughnessCoefficient: number
}

export interface Simulation {
  id: string
  name: string
  userId: string
  status: SimulationStatus
  riverSection: string
  startTime?: string
  endTime?: string
  terrainFile?: string
  flowFile?: string
  sedimentFile?: string
  parameters: SimulationParameters
  progress: number
  warningCount: number
  createdAt: string
  updatedAt: string
  hasAbnormalPit?: boolean
  abnormalPitCount?: number
  predictionAccuracy?: number
}

export interface SimulationLog {
  id: string
  simulationId: string
  step: SimulationStatus
  message: string
  level: 'info' | 'success' | 'warning' | 'error'
  timestamp: string
}

export interface Warning {
  id: string
  simulationId: string
  handlerId?: string
  level: WarningLevel
  type: WarningType
  location: string
  value: number
  threshold: number
  status: 'pending' | 'reviewed' | 'resolved'
  description: string
  reviewComment?: string
  createdAt: string
  handledAt?: string
}

export interface Report {
  id: string
  simulationId: string
  name: string
  filePath: string
  status: 'generating' | 'ready' | 'error'
  createdAt: string
}

export interface Approval {
  id: string
  simulationId: string
  approverId: string
  level: 1 | 2
  status: ApprovalStatus
  comment?: string
  createdAt: string
  approvedAt?: string
}

export interface Recommendation {
  id: string
  name: string
  riverSection: string
  gateSchedule: Record<string, number>
  expectedSedimentReduction: number
  confidence: number
  historicalSimulations: string[]
}

export interface WarningThreshold {
  id: string
  name: string
  type: WarningType
  value: number
  unit: string
  level: WarningLevel
  enabled: boolean
}

export interface MonitorData {
  timestamp: string
  sedimentConcentration: number[]
  erosionRate: number[]
  channelShift: number
  waterDepth: number[]
  flowVelocity: number[]
  abnormalPitDepth?: number
}

export interface AnalyticsData {
  completionRate: number
  predictionAccuracy: number
  averageResponseTime: number
  totalSimulations: number
  warningsToday: number
  approvalsPending: number
  dailyTrend: { date: string; value: number }[]
  accuracyTrend: { date: string; value: number }[]
}

export interface TerrainData {
  width: number
  height: number
  resolution: number
  elevation: number[][]
  minElevation: number
  maxElevation: number
}

export interface FlowData {
  timestamps: string[]
  discharge: number[]
  waterLevel: number[]
}

export interface SedimentData {
  grainSize: number[]
  percentage: number[]
  d50: number
  d90: number
}

export interface ParsedFiles {
  terrain?: TerrainData
  flow?: FlowData
  sediment?: SedimentData
}
