import { db } from '../models/Database'
import dayjs from 'dayjs'
import type { SimulationStatus, MonitorData, WarningType, ParsedFiles } from '../types'

const STATUS_FLOW: SimulationStatus[] = [
  'pending',
  'meshing',
  'initializing',
  'flow_calc',
  'sediment_calc',
  'bed_evolution',
  'completed',
]

const STATUS_DURATIONS: Record<SimulationStatus, number> = {
  pending: 0,
  meshing: 3000,
  initializing: 2000,
  flow_calc: 5000,
  sediment_calc: 4000,
  bed_evolution: 6000,
  completed: 0,
  error: 0,
}

const STATUS_PROGRESS: Record<SimulationStatus, [number, number]> = {
  pending: [0, 0],
  meshing: [0, 15],
  initializing: [15, 25],
  flow_calc: [25, 50],
  sediment_calc: [50, 70],
  bed_evolution: [70, 95],
  completed: [95, 100],
  error: [0, 100],
}

export class SimulationEngineService {
  private runningSimulations: Map<string, NodeJS.Timeout> = new Map()
  private monitorTimers: Map<string, NodeJS.Timeout> = new Map()
  private simulationContext: Map<string, {
    parsedData: ParsedFiles
    dataPointIndex: number
    flowDischarge: number
    avgElevation: number
    sedimentD50: number
    elevationProfile: number[]
  }> = new Map()
  private io: any

  setSocketIO(io: any) {
    this.io = io
  }

  private broadcast(event: string, data: any) {
    if (this.io) {
      this.io.emit(event, data)
    }
  }

  public async startSimulation(simulationId: string): Promise<void> {
    const sim = db.simulations.find((s) => s.id === simulationId)
    if (!sim) return

    console.log(`[Engine] 启动模拟任务: ${simulationId} - ${sim.name}`)

    const parsedData = db.parsedFiles.get(simulationId) || {}
    this.initializeSimulationContext(simulationId, parsedData)

    db.addLog({
      simulationId,
      step: sim.status,
      message: '开始执行模拟任务',
      level: 'info',
    })

    this.runStatusMachine(simulationId)
    this.startMonitorDataGeneration(simulationId)
  }

  private initializeSimulationContext(simulationId: string, parsedData: ParsedFiles) {
    let flowDischarge = 1500
    let avgElevation = 15
    let sedimentD50 = 0.12
    const elevationProfile: number[] = []

    if (parsedData.flow && parsedData.flow.discharge.length > 0) {
      const discharges = parsedData.flow.discharge
      flowDischarge = discharges[Math.floor(Math.random() * discharges.length)]
      console.log(`[Engine] 使用真实流量数据: ${flowDischarge.toFixed(1)} m³/s`)
    }

    if (parsedData.terrain && parsedData.terrain.elevation.length > 0) {
      const elevations = parsedData.terrain.elevation
      avgElevation = (parsedData.terrain.minElevation + parsedData.terrain.maxElevation) / 2

      const midRow = Math.floor(elevations.length / 2)
      const step = Math.max(1, Math.floor(elevations[midRow].length / 10))
      for (let i = 0; i < 10; i++) {
        const colIdx = Math.min(i * step, elevations[midRow].length - 1)
        elevationProfile.push(elevations[midRow][colIdx])
      }
      console.log(`[Engine] 使用真实地形数据: 高程范围 ${parsedData.terrain.minElevation.toFixed(2)} - ${parsedData.terrain.maxElevation.toFixed(2)}m`)
    }

    if (parsedData.sediment && parsedData.sediment.d50) {
      sedimentD50 = parsedData.sediment.d50
      console.log(`[Engine] 使用真实泥沙数据: d50=${sedimentD50.toFixed(3)}mm`)
    }

    this.simulationContext.set(simulationId, {
      parsedData,
      dataPointIndex: 0,
      flowDischarge,
      avgElevation,
      sedimentD50,
      elevationProfile: elevationProfile.length > 0 ? elevationProfile : Array(10).fill(avgElevation),
    })
  }

  private runStatusMachine(simulationId: string): void {
    const processNextStatus = () => {
      const sim = db.simulations.find((s) => s.id === simulationId)
      if (!sim || sim.status === 'completed' || sim.status === 'error') {
        this.cleanup(simulationId)
        return
      }

      const currentIndex = STATUS_FLOW.indexOf(sim.status)
      if (currentIndex === -1 || currentIndex >= STATUS_FLOW.length - 1) {
        this.cleanup(simulationId)
        return
      }

      const nextStatus = STATUS_FLOW[currentIndex + 1]
      const duration = STATUS_DURATIONS[nextStatus]

      const timer = setTimeout(() => {
        this.transitionToStatus(simulationId, nextStatus)

        if (nextStatus === 'completed') {
          this.onSimulationComplete(simulationId)
          this.cleanup(simulationId)
        } else {
          processNextStatus()
        }
      }, duration)

      this.runningSimulations.set(simulationId, timer)
    }

    processNextStatus()
  }

  private transitionToStatus(simulationId: string, status: SimulationStatus): void {
    const sim = db.updateSimulation(simulationId, { status })
    if (!sim) return

    const [minProgress, maxProgress] = STATUS_PROGRESS[status]
    const progress = Math.round(minProgress + Math.random() * (maxProgress - minProgress))
    db.updateSimulation(simulationId, { progress })

    const messages: Record<SimulationStatus, string> = {
      pending: '数据校验中...',
      meshing: '正在生成自适应网格...',
      initializing: '模型初始化，加载边界条件...',
      flow_calc: '水流计算进行中...',
      sediment_calc: '泥沙输移计算进行中...',
      bed_evolution: '河床演变计算进行中...',
      completed: '模拟计算完成',
      error: '模拟出现异常',
    }

    db.addLog({
      simulationId,
      step: status,
      message: messages[status],
      level: status === 'error' ? 'error' : status === 'completed' ? 'success' : 'info',
    })

    console.log(`[Engine] 任务 ${simulationId} 状态变更: ${status}, 进度: ${progress}%`)

    this.broadcast('simulation:update', {
      id: simulationId,
      status,
      progress,
    })
  }

  private startMonitorDataGeneration(simulationId: string): void {
    const generateData = () => {
      const sim = db.simulations.find((s) => s.id === simulationId)
      if (!sim || sim.status === 'completed' || sim.status === 'error') {
        const timer = this.monitorTimers.get(simulationId)
        if (timer) clearInterval(timer)
        return
      }

      const data = this.generateMonitorDataPoint(simulationId)
      db.addMonitorData(simulationId, data)

      this.checkWarnings(simulationId, data)

      this.broadcast('monitor:data', {
        simulationId,
        data,
      })
    }

    const timer = setInterval(generateData, 1000)
    this.monitorTimers.set(simulationId, timer)
    generateData()
  }

  private generateMonitorDataPoint(simulationId: string): MonitorData {
    const sim = db.simulations.find((s) => s.id === simulationId)
    const context = this.simulationContext.get(simulationId)
    const sectionCount = 10

    if (!context) {
      this.initializeSimulationContext(simulationId, db.parsedFiles.get(simulationId) || {})
    }

    const ctx = this.simulationContext.get(simulationId)!
    ctx.dataPointIndex++

    const t = ctx.dataPointIndex

    const dischargeFactor = Math.log10(Math.max(ctx.flowDischarge, 100)) / 3
    const baseSediment = ctx.sedimentD50 * 10 * dischargeFactor

    const sedimentConcentration = Array.from({ length: sectionCount }, (_, i) => {
      const elevationFactor = 1 + (ctx.avgElevation - ctx.elevationProfile[i]) / ctx.avgElevation * 0.5
      const temporalFactor = 1 + Math.sin(t * 0.1 + i * 0.5) * 0.15
      const noise = 1 + (Math.random() - 0.5) * 0.1
      return Math.round(baseSediment * elevationFactor * temporalFactor * noise * 100) / 100
    })

    const shearStressFactor = dischargeFactor * 0.8
    const baseErosion = (ctx.sedimentD50 < 0.1 ? -0.2 : 0.1) * shearStressFactor

    const erosionRate = Array.from({ length: sectionCount }, (_, i) => {
      const slopeFactor = 1 + (i - sectionCount / 2) / sectionCount
      const temporalFactor = 1 + Math.sin(t * 0.08 + i * 0.7) * 0.2
      const noise = 1 + (Math.random() - 0.5) * 0.15
      return Math.round(baseErosion * slopeFactor * temporalFactor * noise * 1000) / 1000
    })

    const channelShift = Math.round(
      (3 + dischargeFactor * 8 + Math.sin(t * 0.05) * 2 + (Math.random() - 0.5) * 1) * 10
    ) / 10

    const waterDepth = Array.from({ length: sectionCount }, (_, i) => {
      const elevationDiff = ctx.avgElevation - ctx.elevationProfile[i]
      const baseDepth = 5 + dischargeFactor * 5
      const depth = Math.max(1, baseDepth + elevationDiff * 0.3 + Math.sin(t * 0.06 + i * 0.4) * 1)
      return Math.round(depth * 10) / 10
    })

    const flowVelocity = Array.from({ length: sectionCount }, (_, i) => {
      const crossSectionalArea = waterDepth[i] * 100
      const velocity = ctx.flowDischarge / crossSectionalArea * 10
      const finalVelocity = Math.max(0.5, velocity + (Math.random() - 0.5) * 0.5)
      return Math.round(finalVelocity * 10) / 10
    })

    let abnormalPitDepth: number | undefined
    if (sim && ctx.sedimentD50 < 0.05 && Math.random() < 0.08) {
      abnormalPitDepth = Math.round((1 + dischargeFactor * 2 + Math.random() * 1) * 100) / 100
    }

    return {
      timestamp: dayjs().format('HH:mm:ss'),
      sedimentConcentration,
      erosionRate,
      channelShift,
      waterDepth,
      flowVelocity,
      abnormalPitDepth,
    }
  }

  private checkWarnings(simulationId: string, data: MonitorData): void {
    const sim = db.simulations.find((s) => s.id === simulationId)
    if (!sim) return

    const thresholds = db.warningThresholds.filter((t) => t.enabled)

    for (const threshold of thresholds) {
      let currentValue: number | null = null
      let location = ''

      switch (threshold.type) {
        case 'sediment_concentration': {
          const maxVal = Math.max(...data.sedimentConcentration)
          const maxIndex = data.sedimentConcentration.indexOf(maxVal)
          if (maxVal > threshold.value) {
            currentValue = maxVal
            location = `断面${maxIndex + 1}处`
          }
          break
        }
        case 'erosion_rate': {
          const maxVal = Math.max(...data.erosionRate.map(Math.abs))
          const maxIndex = data.erosionRate.findIndex((v) => Math.abs(v) === maxVal)
          if (maxVal > threshold.value) {
            currentValue = maxVal
            location = `断面${maxIndex + 1}处`
          }
          break
        }
        case 'channel_shift':
          if (data.channelShift > threshold.value) {
            currentValue = data.channelShift
            location = '主河道'
          }
          break
        case 'levee_threat': {
          const maxErosion = Math.max(...data.erosionRate)
          if (maxErosion > threshold.value) {
            currentValue = maxErosion
            location = '左岸堤防'
          }
          break
        }
        case 'abnormal_pit':
          if (data.abnormalPitDepth && data.abnormalPitDepth > threshold.value) {
            currentValue = data.abnormalPitDepth
            location = `随机冲刷坑`
            
            const pitCount = db.recordAbnormalPit(sim.riverSection)
            db.updateSimulation(simulationId, {
              hasAbnormalPit: true,
              abnormalPitCount: pitCount,
            })

            if (pitCount >= 3) {
              this.broadcast('system:pause', {
                reason: db.pauseReason,
                riverSection: sim.riverSection,
              })
            }
          }
          break
      }

      if (currentValue !== null) {
        const existingWarning = db.warnings.find(
          (w) =>
            w.simulationId === simulationId &&
            w.type === threshold.type &&
            w.status === 'pending'
        )

        if (!existingWarning) {
          const warning = db.addWarning({
            simulationId,
            level: threshold.level,
            type: threshold.type as WarningType,
            location,
            value: currentValue,
            threshold: threshold.value,
            status: 'pending',
            description: `${threshold.name}超过阈值，当前值: ${currentValue}${threshold.unit}，阈值: ${threshold.value}${threshold.unit}`,
          })

          db.addLog({
            simulationId,
            step: sim.status,
            message: `触发预警: ${threshold.name} - ${location}`,
            level: threshold.level === 'critical' ? 'error' : 'warning',
          })

          this.broadcast('warning:new', warning)

          console.log(`[Engine] 触发预警: ${threshold.type}, 值: ${currentValue}, 阈值: ${threshold.value}`)
        }
      }
    }
  }

  private onSimulationComplete(simulationId: string): void {
    const sim = db.simulations.find((s) => s.id === simulationId)
    if (!sim) return

    const monitorData = db.getMonitorData(simulationId)
    let predictionAccuracy = 75 + Math.random() * 15

    if (monitorData.length > 0) {
      const ctx = this.simulationContext.get(simulationId)
      if (ctx) {
        const parsedData = ctx.parsedData
        let dataConsistencyScore = 0

        if (parsedData.flow && parsedData.flow.discharge.length > 0) {
          const avgDischarge = parsedData.flow.discharge.reduce((a, b) => a + b, 0) / parsedData.flow.discharge.length
          const velocityConsistency = monitorData.every((d) => {
            const avgVelocity = d.flowVelocity.reduce((a, b) => a + b, 0) / d.flowVelocity.length
            return avgVelocity > 0.5 && avgVelocity < 10
          })
          dataConsistencyScore += velocityConsistency ? 20 : 10
        } else {
          dataConsistencyScore += 15
        }

        if (parsedData.terrain && parsedData.terrain.elevation.length > 0) {
          dataConsistencyScore += 15
        } else {
          dataConsistencyScore += 10
        }

        if (parsedData.sediment && parsedData.sediment.d50) {
          dataConsistencyScore += 15
        } else {
          dataConsistencyScore += 10
        }

        const sedimentStability = monitorData.length >= 10
          ? 1 - Math.abs(monitorData.slice(-10)[0].sedimentConcentration[0] - monitorData[monitorData.length - 1].sedimentConcentration[0]) / 5
          : 0.7
        dataConsistencyScore += Math.max(0, Math.min(30, sedimentStability * 30))

        const warningCount = sim.warningCount || 0
        const warningPenalty = Math.min(20, warningCount * 3)
        dataConsistencyScore = Math.max(0, dataConsistencyScore - warningPenalty)

        predictionAccuracy = Math.round((60 + dataConsistencyScore) * 10) / 10
      }
    }

    predictionAccuracy = Math.min(98, Math.max(60, predictionAccuracy))

    db.updateSimulation(simulationId, {
      progress: 100,
      endTime: dayjs().toISOString(),
      predictionAccuracy,
    })

    db.addLog({
      simulationId,
      step: 'completed',
      message: `模拟计算全部完成，预测准确度: ${predictionAccuracy}%，等待审批`,
      level: 'success',
    })

    db.addApproval({
      simulationId,
      approverId: 'u2',
      level: 1,
      status: 'pending',
      comment: '',
    })

    this.broadcast('simulation:completed', {
      id: simulationId,
      name: sim.name,
      predictionAccuracy,
    })

    console.log(`[Engine] 模拟任务完成: ${simulationId}, 预测准确度: ${predictionAccuracy}%`)
  }

  public stopSimulation(simulationId: string): void {
    this.cleanup(simulationId)

    db.updateSimulation(simulationId, { status: 'error' })

    db.addLog({
      simulationId,
      step: 'error',
      message: '模拟任务被手动终止',
      level: 'error',
    })

    this.broadcast('simulation:stopped', { id: simulationId })
  }

  private cleanup(simulationId: string): void {
    const statusTimer = this.runningSimulations.get(simulationId)
    if (statusTimer) {
      clearTimeout(statusTimer)
      this.runningSimulations.delete(simulationId)
    }

    const monitorTimer = this.monitorTimers.get(simulationId)
    if (monitorTimer) {
      clearInterval(monitorTimer)
      this.monitorTimers.delete(simulationId)
    }
  }

  public isRunning(simulationId: string): boolean {
    return this.runningSimulations.has(simulationId)
  }
}

export const simulationEngine = new SimulationEngineService()
