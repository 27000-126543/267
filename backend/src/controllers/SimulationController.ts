import { Request, Response } from 'express'
import { db } from '../models/Database'
import { simulationEngine } from '../services/SimulationEngineService'
import { fileParserService } from '../services/FileParserService'
import dayjs from 'dayjs'
import path from 'path'
import fs from 'fs'

export class SimulationController {
  public async getAllSimulations(req: Request, res: Response) {
    try {
      const { status, riverSection } = req.query
      let simulations = [...db.simulations]

      if (status && status !== 'all') {
        simulations = simulations.filter((s) => s.status === status)
      }
      if (riverSection) {
        simulations = simulations.filter((s) =>
          s.riverSection.includes(String(riverSection))
        )
      }

      res.json({
        success: true,
        data: simulations,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取模拟任务列表失败',
        error,
      })
    }
  }

  public async getSimulationById(req: Request, res: Response) {
    try {
      const { id } = req.params
      const simulation = db.simulations.find((s) => s.id === id)

      if (!simulation) {
        return res.status(404).json({
          success: false,
          message: '模拟任务不存在',
        })
      }

      const logs = db.getLogsBySimulation(id)
      const monitorData = db.getMonitorData(id)
      const warnings = db.warnings.filter((w) => w.simulationId === id)
      const approvals = db.getApprovalsBySimulation(id)

      res.json({
        success: true,
        data: {
          simulation,
          logs,
          monitorData,
          warnings,
          approvals,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取模拟任务详情失败',
        error,
      })
    }
  }

  public async createSimulation(req: Request, res: Response) {
    try {
      if (db.isNewTaskPaused) {
        return res.status(403).json({
          success: false,
          message: db.pauseReason || '系统已暂停创建新任务',
        })
      }

      const { name, userId, riverSection, parameters } = req.body

      const files = req.files as any
      let terrainFile: string | undefined
      let flowFile: string | undefined
      let sedimentFile: string | undefined

      if (files?.terrain) {
        terrainFile = files.terrain[0]?.filename
      }
      if (files?.flow) {
        flowFile = files.flow[0]?.filename
      }
      if (files?.sediment) {
        sedimentFile = files.sediment[0]?.filename
      }

      const simulation = db.addSimulation({
        name,
        userId: userId || 'u1',
        status: 'pending',
        riverSection,
        terrainFile,
        flowFile,
        sedimentFile,
        parameters: parameters || {
          simulationDuration: 720,
          timeStep: 300,
          gridResolution: 50,
          sedimentLayers: 5,
          turbulenceModel: 'k-epsilon',
          roughnessCoefficient: 0.025,
        },
        progress: 0,
        warningCount: 0,
      })

      if (terrainFile || flowFile || sedimentFile) {
        const terrainPath = terrainFile ? path.join(__dirname, '../../uploads', terrainFile) : undefined
        const flowPath = flowFile ? path.join(__dirname, '../../uploads', flowFile) : undefined
        const sedimentPath = sedimentFile ? path.join(__dirname, '../../uploads', sedimentFile) : undefined

        const parsedData = await fileParserService.parseFiles(terrainPath, flowPath, sedimentPath)
        db.parsedFiles.set(simulation.id, parsedData)

        db.addLog({
          simulationId: simulation.id,
          step: 'pending',
          message: '文件解析完成，数据校验通过',
          level: 'success',
        })
      }

      res.json({
        success: true,
        data: simulation,
        message: '模拟任务创建成功',
      })
    } catch (error) {
      console.error('创建模拟任务失败:', error)
      res.status(500).json({
        success: false,
        message: '创建模拟任务失败',
        error,
      })
    }
  }

  public async startSimulation(req: Request, res: Response) {
    try {
      const { id } = req.params
      const simulation = db.simulations.find((s) => s.id === id)

      if (!simulation) {
        return res.status(404).json({
          success: false,
          message: '模拟任务不存在',
        })
      }

      if (simulationEngine.isRunning(id)) {
        return res.json({
          success: true,
          message: '模拟任务已在运行中',
          data: simulation,
        })
      }

      db.updateSimulation(id, { startTime: dayjs().toISOString() })
      simulationEngine.startSimulation(id)

      res.json({
        success: true,
        message: '模拟任务已启动',
        data: simulation,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '启动模拟任务失败',
        error,
      })
    }
  }

  public async stopSimulation(req: Request, res: Response) {
    try {
      const { id } = req.params
      simulationEngine.stopSimulation(id)

      res.json({
        success: true,
        message: '模拟任务已停止',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '停止模拟任务失败',
        error,
      })
    }
  }

  public async getMonitorData(req: Request, res: Response) {
    try {
      const { id } = req.params
      const data = db.getMonitorData(id)

      res.json({
        success: true,
        data,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取监控数据失败',
        error,
      })
    }
  }

  public async getSimulationLogs(req: Request, res: Response) {
    try {
      const { id } = req.params
      const logs = db.getLogsBySimulation(id)

      res.json({
        success: true,
        data: logs,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取计算日志失败',
        error,
      })
    }
  }

  public async getSystemStatus(req: Request, res: Response) {
    try {
      res.json({
        success: true,
        data: {
          isPaused: db.isNewTaskPaused,
          pauseReason: db.pauseReason,
          activeSimulations: db.simulations.filter((s) =>
            ['meshing', 'initializing', 'flow_calc', 'sediment_calc', 'bed_evolution'].includes(s.status)
          ).length,
          totalSimulations: db.simulations.length,
          pendingWarnings: db.warnings.filter((w) => w.status === 'pending').length,
          pendingApprovals: db.approvals.filter((a) => a.status === 'pending').length,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取系统状态失败',
        error,
      })
    }
  }

  public async resumeNewTasks(req: Request, res: Response) {
    try {
      db.isNewTaskPaused = false
      db.pauseReason = ''

      const sections = Array.from(db.abnormalPitCounts.keys())
      for (const section of sections) {
        db.resetAbnormalPitCount(section)
      }

      res.json({
        success: true,
        message: '已恢复新任务创建',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '恢复新任务失败',
        error,
      })
    }
  }
}

export const simulationController = new SimulationController()
