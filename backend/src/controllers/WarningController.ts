import { Request, Response } from 'express'
import { db } from '../models/Database'
import dayjs from 'dayjs'

export class WarningController {
  public async getAllWarnings(req: Request, res: Response) {
    try {
      const { status, level, simulationId } = req.query
      let warnings = [...db.warnings]

      if (status && status !== 'all') {
        warnings = warnings.filter((w) => w.status === status)
      }
      if (level && level !== 'all') {
        warnings = warnings.filter((w) => w.level === level)
      }
      if (simulationId) {
        warnings = warnings.filter((w) => w.simulationId === simulationId)
      }

      res.json({
        success: true,
        data: warnings,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取预警列表失败',
        error,
      })
    }
  }

  public async getWarningById(req: Request, res: Response) {
    try {
      const { id } = req.params
      const warning = db.warnings.find((w) => w.id === id)

      if (!warning) {
        return res.status(404).json({
          success: false,
          message: '预警不存在',
        })
      }

      const simulation = db.simulations.find((s) => s.id === warning.simulationId)

      res.json({
        success: true,
        data: {
          warning,
          simulation,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取预警详情失败',
        error,
      })
    }
  }

  public async handleWarning(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { status, reviewComment, handlerId, applyAdjustment } = req.body

      const warning = db.warnings.find((w) => w.id === id)
      if (!warning) {
        return res.status(404).json({
          success: false,
          message: '预警不存在',
        })
      }

      const index = db.warnings.findIndex((w) => w.id === id)
      db.warnings[index] = {
        ...warning,
        status: status || 'reviewed',
        reviewComment,
        handlerId: handlerId || 'u1',
        handledAt: dayjs().toISOString(),
      }

      db.addLog({
        simulationId: warning.simulationId,
        step: db.simulations.find((s) => s.id === warning.simulationId)?.status || 'pending',
        message: `预警已处理: ${warning.description}`,
        level: 'success',
      })

      if (applyAdjustment) {
        db.addLog({
          simulationId: warning.simulationId,
          step: db.simulations.find((s) => s.id === warning.simulationId)?.status || 'pending',
          message: '已自动调整闸门调度方案，重新计算中',
          level: 'info',
        })
      }

      res.json({
        success: true,
        message: '预警处理成功',
        data: db.warnings[index],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '处理预警失败',
        error,
      })
    }
  }

  public async getThresholds(req: Request, res: Response) {
    try {
      res.json({
        success: true,
        data: db.warningThresholds,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取预警阈值失败',
        error,
      })
    }
  }

  public async updateThreshold(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { value, enabled } = req.body

      const index = db.warningThresholds.findIndex((t) => t.id === id)
      if (index === -1) {
        return res.status(404).json({
          success: false,
          message: '阈值不存在',
        })
      }

      if (value !== undefined) {
        db.warningThresholds[index].value = value
      }
      if (enabled !== undefined) {
        db.warningThresholds[index].enabled = enabled
      }

      res.json({
        success: true,
        message: '阈值更新成功',
        data: db.warningThresholds[index],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '更新阈值失败',
        error,
      })
    }
  }
}

export const warningController = new WarningController()
