import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import type {
  User,
  Simulation,
  Warning,
  Report,
  Approval,
  Recommendation,
  WarningThreshold,
  SimulationLog,
  MonitorData,
  AnalyticsData,
} from '../types'

class Database {
  private static instance: Database

  public users: User[] = []
  public simulations: Simulation[] = []
  public warnings: Warning[] = []
  public reports: Report[] = []
  public approvals: Approval[] = []
  public recommendations: Recommendation[] = []
  public warningThresholds: WarningThreshold[] = []
  public simulationLogs: SimulationLog[] = []
  public monitorData: Map<string, MonitorData[]> = new Map()
  public parsedFiles: Map<string, any> = new Map()
  public isNewTaskPaused: boolean = false
  public pauseReason: string = ''
  public abnormalPitCounts: Map<string, number> = new Map()

  private constructor() {
    this.initializeData()
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database()
    }
    return Database.instance
  }

  private initializeData() {
    this.users = [
      {
        id: 'u1',
        username: 'engineer01',
        name: '张工',
        email: 'zhanggong@water.gov.cn',
        role: 'engineer',
        department: '河床工程科',
        status: 'active',
      },
      {
        id: 'u2',
        username: 'expert01',
        name: '李教授',
        email: 'lijiaoshou@water.gov.cn',
        role: 'expert',
        department: '水文泥沙研究所',
        status: 'active',
      },
      {
        id: 'u3',
        username: 'chief01',
        name: '王总工',
        email: 'wangzonggong@water.gov.cn',
        role: 'chief',
        department: '防汛指挥部',
        status: 'active',
      },
      {
        id: 'u4',
        username: 'manager01',
        name: '刘主任',
        email: 'liuzhuren@water.gov.cn',
        role: 'manager',
        department: '河道管理处',
        status: 'active',
      },
      {
        id: 'u5',
        username: 'scientist01',
        name: '陈首席',
        email: 'chenshouxi@water.gov.cn',
        role: 'scientist',
        department: '水利科学研究院',
        status: 'active',
      },
    ]

    this.warningThresholds = [
      { id: 't1', name: '含沙量阈值', type: 'sediment_concentration', value: 2.5, unit: 'kg/m³', level: 'warning', enabled: true },
      { id: 't2', name: '冲淤速率阈值', type: 'erosion_rate', value: 0.5, unit: 'm/天', level: 'warning', enabled: true },
      { id: 't3', name: '主槽摆动阈值', type: 'channel_shift', value: 20, unit: 'm', level: 'warning', enabled: true },
      { id: 't4', name: '堤防安全阈值', type: 'levee_threat', value: 1.5, unit: 'm', level: 'critical', enabled: true },
      { id: 't5', name: '非物理冲刷坑阈值', type: 'abnormal_pit', value: 2.0, unit: 'm', level: 'critical', enabled: true },
    ]

    const now = dayjs()

    this.simulations = [
      {
        id: 'sim001',
        name: '长江下游段2026年汛前冲淤预测',
        userId: 'u1',
        status: 'bed_evolution',
        riverSection: '长江下游-南京至江阴段',
        startTime: now.subtract(2, 'hour').toISOString(),
        terrainFile: 'terrain_nj_jy_2026.tif',
        flowFile: 'flow_series_2026_06.xlsx',
        sedimentFile: 'sediment_gradation_2026.csv',
        parameters: {
          simulationDuration: 720,
          timeStep: 300,
          gridResolution: 50,
          sedimentLayers: 5,
          turbulenceModel: 'k-epsilon',
          roughnessCoefficient: 0.025,
        },
        progress: 78,
        warningCount: 2,
        createdAt: now.subtract(2, 'hour').toISOString(),
        updatedAt: now.subtract(10, 'minute').toISOString(),
      },
      {
        id: 'sim002',
        name: '黄河三门峡库区泥沙淤积模拟',
        userId: 'u1',
        status: 'completed',
        riverSection: '黄河-三门峡库区',
        startTime: now.subtract(1, 'day').toISOString(),
        endTime: now.subtract(2, 'hour').toISOString(),
        terrainFile: 'terrain_smx_2026.tif',
        flowFile: 'flow_smx_2026.xlsx',
        sedimentFile: 'sediment_smx_2026.csv',
        parameters: {
          simulationDuration: 1440,
          timeStep: 600,
          gridResolution: 100,
          sedimentLayers: 8,
          turbulenceModel: 'k-omega',
          roughnessCoefficient: 0.03,
        },
        progress: 100,
        warningCount: 5,
        predictionAccuracy: 89.5,
        createdAt: now.subtract(1, 'day').toISOString(),
        updatedAt: now.subtract(2, 'hour').toISOString(),
      },
    ]

    this.warnings = [
      {
        id: 'w001',
        simulationId: 'sim001',
        level: 'danger',
        type: 'erosion_rate',
        location: '南京长江大桥上游3km处',
        value: 0.85,
        threshold: 0.5,
        status: 'pending',
        description: '局部冲淤速率超过安全阈值，可能影响堤防稳定',
        createdAt: now.subtract(20, 'minute').toISOString(),
      },
      {
        id: 'w002',
        simulationId: 'sim002',
        level: 'warning',
        type: 'sediment_concentration',
        location: '三门峡水库坝下10km处',
        value: 2.8,
        threshold: 2.5,
        status: 'reviewed',
        description: '含沙量略超阈值，已复核确认对堤防无影响',
        reviewComment: '已复核，属正常汛前冲刷现象',
        handlerId: 'u1',
        createdAt: now.subtract(2, 'hour').toISOString(),
        handledAt: now.subtract(1, 'hour').toISOString(),
      },
    ]

    this.approvals = [
      {
        id: 'a001',
        simulationId: 'sim002',
        approverId: 'u2',
        level: 1,
        status: 'approved',
        comment: '模拟结果合理，参数选择正确，数据质量良好',
        createdAt: now.subtract(1, 'hour').toISOString(),
        approvedAt: now.subtract(30, 'minute').toISOString(),
      },
      {
        id: 'a002',
        simulationId: 'sim001',
        approverId: 'u2',
        level: 1,
        status: 'pending',
        comment: '',
        createdAt: now.subtract(5, 'minute').toISOString(),
      },
    ]

    this.recommendations = [
      {
        id: 'rec001',
        name: '三门峡水库汛期调度优化方案A',
        riverSection: '黄河-三门峡库区',
        gateSchedule: { '泄洪洞1': 350, '泄洪洞2': 350, '排沙洞1': 200, '排沙洞2': 200 },
        expectedSedimentReduction: 18.5,
        confidence: 92,
        historicalSimulations: ['sim002'],
      },
    ]
  }

  public addSimulation(simulation: Omit<Simulation, 'id' | 'createdAt' | 'updatedAt'>): Simulation {
    const now = dayjs().toISOString()
    const newSim: Simulation = {
      ...simulation,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    }
    this.simulations.unshift(newSim)
    return newSim
  }

  public updateSimulation(id: string, updates: Partial<Simulation>): Simulation | null {
    const index = this.simulations.findIndex((s) => s.id === id)
    if (index === -1) return null
    this.simulations[index] = {
      ...this.simulations[index],
      ...updates,
      updatedAt: dayjs().toISOString(),
    }
    return this.simulations[index]
  }

  public addWarning(warning: Omit<Warning, 'id' | 'createdAt'>): Warning {
    const newWarning: Warning = {
      ...warning,
      id: uuidv4(),
      createdAt: dayjs().toISOString(),
    }
    this.warnings.unshift(newWarning)
    
    const sim = this.simulations.find((s) => s.id === warning.simulationId)
    if (sim) {
      this.updateSimulation(warning.simulationId, { warningCount: sim.warningCount + 1 })
    }
    
    return newWarning
  }

  public addLog(log: Omit<SimulationLog, 'id' | 'timestamp'>): SimulationLog {
    const newLog: SimulationLog = {
      ...log,
      id: uuidv4(),
      timestamp: dayjs().toISOString(),
    }
    this.simulationLogs.push(newLog)
    return newLog
  }

  public getLogsBySimulation(simulationId: string): SimulationLog[] {
    return this.simulationLogs.filter((l) => l.simulationId === simulationId)
  }

  public addApproval(approval: Omit<Approval, 'id' | 'createdAt'>): Approval {
    const newApproval: Approval = {
      ...approval,
      id: uuidv4(),
      createdAt: dayjs().toISOString(),
    }
    this.approvals.unshift(newApproval)
    return newApproval
  }

  public updateApproval(id: string, updates: Partial<Approval>): Approval | null {
    const index = this.approvals.findIndex((a) => a.id === id)
    if (index === -1) return null
    this.approvals[index] = { ...this.approvals[index], ...updates }
    return this.approvals[index]
  }

  public getApprovalsBySimulation(simulationId: string): Approval[] {
    return this.approvals.filter((a) => a.simulationId === simulationId)
  }

  public addMonitorData(simulationId: string, data: MonitorData) {
    if (!this.monitorData.has(simulationId)) {
      this.monitorData.set(simulationId, [])
    }
    const dataArray = this.monitorData.get(simulationId)!
    dataArray.push(data)
    if (dataArray.length > 100) {
      dataArray.shift()
    }
  }

  public getMonitorData(simulationId: string): MonitorData[] {
    return this.monitorData.get(simulationId) || []
  }

  public getAnalytics(): AnalyticsData {
    const completed = this.simulations.filter((s) => s.status === 'completed').length
    const total = this.simulations.length
    const completionRate = total > 0 ? Math.round((completed / total) * 100 * 10) / 10 : 0

    const today = dayjs().format('YYYY-MM-DD')
    const warningsToday = this.warnings.filter((w) => dayjs(w.createdAt).format('YYYY-MM-DD') === today).length
    const approvalsPending = this.approvals.filter((a) => a.status === 'pending').length

    const completedSims = this.simulations.filter((s) => s.status === 'completed')
    let predictionAccuracy = 0
    if (completedSims.length > 0) {
      const simsWithAccuracy = completedSims.filter((s) => s.predictionAccuracy !== undefined && s.predictionAccuracy !== null)
      if (simsWithAccuracy.length > 0) {
        const accuracies = simsWithAccuracy.map((s) => s.predictionAccuracy as number)
        predictionAccuracy = Math.round((accuracies.reduce((a, b) => a + b, 0) / accuracies.length) * 10) / 10
      } else {
        predictionAccuracy = 75
      }
    }

    let averageResponseTime = 0
    const handledWarnings = this.warnings.filter((w) => w.handledAt)
    if (handledWarnings.length > 0) {
      const responseTimes = handledWarnings.map((w) => {
        const createdAt = dayjs(w.createdAt)
        const handledAt = dayjs(w.handledAt!)
        return handledAt.diff(createdAt, 'minute')
      })
      averageResponseTime = Math.round((responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length) * 10) / 10
    } else {
      averageResponseTime = 0
    }

    const dailyTrend = Array.from({ length: 7 }, (_, i) => {
      const date = dayjs().subtract(6 - i, 'day')
      const dateStr = date.format('YYYY-MM-DD')
      const simsOnDate = this.simulations.filter((s) =>
        dayjs(s.createdAt).format('YYYY-MM-DD') === dateStr
      ).length
      return {
        date: date.format('MM-DD'),
        value: simsOnDate,
      }
    })

    const accuracyTrend = Array.from({ length: 7 }, (_, i) => {
      const date = dayjs().subtract(6 - i, 'day')
      const dateStr = date.format('YYYY-MM-DD')
      const completedOnDate = this.simulations.filter(
        (s) => s.status === 'completed' && s.endTime && dayjs(s.endTime).format('YYYY-MM-DD') === dateStr
      )

      let avgAccuracy = 0
      if (completedOnDate.length > 0) {
        const accuracies = completedOnDate.map((s) => s.predictionAccuracy || 75)
        avgAccuracy = Math.round((accuracies.reduce((a, b) => a + b, 0) / accuracies.length) * 10) / 10
      } else if (i === 6 && completedSims.length > 0) {
        avgAccuracy = predictionAccuracy
      }
      return {
        date: date.format('MM-DD'),
        value: avgAccuracy,
      }
    })

    return {
      completionRate,
      predictionAccuracy,
      averageResponseTime,
      totalSimulations: total,
      warningsToday,
      approvalsPending,
      dailyTrend,
      accuracyTrend,
    }
  }

  public recordAbnormalPit(riverSection: string): number {
    const current = this.abnormalPitCounts.get(riverSection) || 0
    const newCount = current + 1
    this.abnormalPitCounts.set(riverSection, newCount)

    if (newCount >= 3) {
      this.isNewTaskPaused = true
      this.pauseReason = `河段【${riverSection}】连续${newCount}次出现非物理冲刷坑，已自动暂停新任务，请首席科学家复核`
    }

    return newCount
  }

  public resetAbnormalPitCount(riverSection: string) {
    this.abnormalPitCounts.set(riverSection, 0)
    const anySectionHasThreePlus = Array.from(this.abnormalPitCounts.values()).some((c) => c >= 3)
    if (!anySectionHasThreePlus) {
      this.isNewTaskPaused = false
      this.pauseReason = ''
    }
  }
}

export const db = Database.getInstance()
