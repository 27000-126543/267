import { Request, Response } from 'express'
import { db } from '../models/Database'
import dayjs from 'dayjs'

export class ApprovalController {
  public async getAllApprovals(req: Request, res: Response) {
    try {
      const { status, level } = req.query
      let approvals = [...db.approvals]

      if (status && status !== 'all') {
        approvals = approvals.filter((a) => a.status === status)
      }
      if (level) {
        approvals = approvals.filter((a) => a.level === Number(level))
      }

      const approvalsWithDetails = approvals.map((approval) => {
        const simulation = db.simulations.find((s) => s.id === approval.simulationId)
        const approver = db.users.find((u) => u.id === approval.approverId)
        return {
          ...approval,
          simulation,
          approver,
        }
      })

      res.json({
        success: true,
        data: approvalsWithDetails,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取审批列表失败',
        error,
      })
    }
  }

  public async getApprovalById(req: Request, res: Response) {
    try {
      const { id } = req.params
      const approval = db.approvals.find((a) => a.id === id)

      if (!approval) {
        return res.status(404).json({
          success: false,
          message: '审批不存在',
        })
      }

      const simulation = db.simulations.find((s) => s.id === approval.simulationId)
      const approver = db.users.find((u) => u.id === approval.approverId)

      res.json({
        success: true,
        data: {
          approval,
          simulation,
          approver,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取审批详情失败',
        error,
      })
    }
  }

  public async handleApproval(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { status, comment, approverId } = req.body

      const approval = db.approvals.find((a) => a.id === id)
      if (!approval) {
        return res.status(404).json({
          success: false,
          message: '审批不存在',
        })
      }

      const updatedApproval = db.updateApproval(id, {
        status,
        comment,
        approvedAt: status === 'approved' ? dayjs().toISOString() : undefined,
      })

      if (status === 'approved' && approval.level === 1) {
        db.addApproval({
          simulationId: approval.simulationId,
          approverId: 'u3',
          level: 2,
          status: 'pending',
        })

        db.addLog({
          simulationId: approval.simulationId,
          step: 'completed',
          message: '一级审批已通过，提交二级审批',
          level: 'success',
        })
      }

      if (status === 'approved' && approval.level === 2) {
        const sim = db.simulations.find((s) => s.id === approval.simulationId)
        if (sim) {
          db.updateSimulation(approval.simulationId, { status: 'completed' })

          db.addLog({
            simulationId: approval.simulationId,
            step: 'completed',
            message: '二级审批已通过，结果已推送至河道管理部门',
            level: 'success',
          })
        }
      }

      if (status === 'rejected') {
        db.addLog({
          simulationId: approval.simulationId,
          step: 'completed',
          message: `审批被退回: ${comment}`,
          level: 'warning',
        })
      }

      res.json({
        success: true,
        message: '审批处理成功',
        data: updatedApproval,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '处理审批失败',
        error,
      })
    }
  }

  public async getApprovalsBySimulation(req: Request, res: Response) {
    try {
      const { simulationId } = req.params
      const approvals = db.getApprovalsBySimulation(simulationId)

      const approvalsWithDetails = approvals.map((approval) => {
        const approver = db.users.find((u) => u.id === approval.approverId)
        return {
          ...approval,
          approver,
        }
      })

      res.json({
        success: true,
        data: approvalsWithDetails,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取审批列表失败',
        error,
      })
    }
  }
}

export const approvalController = new ApprovalController()
