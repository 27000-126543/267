import { Request, Response } from 'express'
import { db } from '../models/Database'

export class AnalyticsController {
  public async getAnalytics(req: Request, res: Response) {
    try {
      const analytics = db.getAnalytics()

      const warningTypeDistribution = [
        { type: '含沙量异常', count: 0, color: '#3E92CC' },
        { type: '冲淤速率异常', count: 0, color: '#FF6B35' },
        { type: '主槽摆动', count: 0, color: '#2EC4B6' },
        { type: '堤防安全威胁', count: 0, color: '#E71D36' },
        { type: '非物理冲刷坑', count: 0, color: '#8B5CF6' },
      ]

      db.warnings.forEach((w) => {
        const typeMap: Record<string, number> = {
          sediment_concentration: 0,
          erosion_rate: 1,
          channel_shift: 2,
          levee_threat: 3,
          abnormal_pit: 4,
        }
        const index = typeMap[w.type]
        if (index !== undefined) {
          warningTypeDistribution[index].count++
        }
      })

      const handledWarnings = db.warnings.filter((w) => w.handledAt)
      const responseTimeDistribution = [
        { range: '0-5min', count: 0 },
        { range: '5-10min', count: 0 },
        { range: '10-20min', count: 0 },
        { range: '20-30min', count: 0 },
        { range: '30min+', count: 0 },
      ]

      handledWarnings.forEach((w) => {
        const createdAt = new Date(w.createdAt).getTime()
        const handledAt = new Date(w.handledAt!).getTime()
        const responseMinutes = (handledAt - createdAt) / (1000 * 60)

        if (responseMinutes <= 5) responseTimeDistribution[0].count++
        else if (responseMinutes <= 10) responseTimeDistribution[1].count++
        else if (responseMinutes <= 20) responseTimeDistribution[2].count++
        else if (responseMinutes <= 30) responseTimeDistribution[3].count++
        else responseTimeDistribution[4].count++
      })

      res.json({
        success: true,
        data: {
          ...analytics,
          warningTypeDistribution,
          responseTimeDistribution,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取统计数据失败',
        error,
      })
    }
  }

  public async getDailyReport(req: Request, res: Response) {
    try {
      const analytics = db.getAnalytics()
      const today = new Date().toISOString().split('T')[0]

      const todaySimulations = db.simulations.filter(
        (s) => s.createdAt.startsWith(today)
      )
      const todayWarnings = db.warnings.filter(
        (w) => w.createdAt.startsWith(today)
      )
      const todayApprovals = db.approvals.filter(
        (a) => a.createdAt.startsWith(today)
      )

      res.json({
        success: true,
        data: {
          date: today,
          totalSimulations: analytics.totalSimulations,
          todaySimulations: todaySimulations.length,
          completionRate: analytics.completionRate,
          predictionAccuracy: analytics.predictionAccuracy,
          averageResponseTime: analytics.averageResponseTime,
          todayWarnings: todayWarnings.length,
          todayApprovals: todayApprovals.length,
          pendingWarnings: db.warnings.filter((w) => w.status === 'pending').length,
          pendingApprovals: db.approvals.filter((a) => a.status === 'pending').length,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '生成日报失败',
        error,
      })
    }
  }
}

export const analyticsController = new AnalyticsController()
